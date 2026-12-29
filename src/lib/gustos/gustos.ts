// Los likes y los favoritos de cada juego. Viven en la base de las cuentas para borrarse con ellas. Lo que
// se guarda está dicho en /privacidad: si cambia aquí, cambia allá.
import { huella, Malo, type Base } from '#lib/cuenta/cuentas.ts';
import { juegos } from '#lib/juegos.ts';

const TABLAS = [
	// `quien` es «c:» y una cuenta, o «a:» y la huella de un aparato sin cuenta.
	`CREATE TABLE IF NOT EXISTS gustos (juego TEXT NOT NULL, quien TEXT NOT NULL, PRIMARY KEY (juego, quien)) WITHOUT ROWID`,
	`CREATE INDEX IF NOT EXISTS gustos_quien ON gustos(quien)`,
	`CREATE TABLE IF NOT EXISTS favoritos (cuenta TEXT NOT NULL, juego TEXT NOT NULL, PRIMARY KEY (cuenta, juego)) WITHOUT ROWID`,
	// El total va aparte para no recorrer todos los likes en cada visita. Lo llevan los disparadores, así
	// que cuadra también cuando se borra una cuenta.
	`CREATE TABLE IF NOT EXISTS gustos_total (juego TEXT PRIMARY KEY, n INTEGER NOT NULL) WITHOUT ROWID`,
	`CREATE TRIGGER IF NOT EXISTS gustos_mas AFTER INSERT ON gustos BEGIN INSERT INTO gustos_total (juego, n) VALUES (NEW.juego, 1) ON CONFLICT (juego) DO UPDATE SET n = n + 1; END`,
	`CREATE TRIGGER IF NOT EXISTS gustos_menos AFTER DELETE ON gustos BEGIN UPDATE gustos_total SET n = n - 1 WHERE juego = OLD.juego; END`
];

export interface Mios {
	gustos: string[];
	favoritos: string[];
}

const juegoDe = (x: unknown) => {
	const j = juegos.find((j) => j.id === x);
	if (!j) throw new Malo(404, 'No conocemos ese juego.');
	return j.id;
};
const conocidos = (x: unknown) => (Array.isArray(x) ? juegos.map((j) => j.id).filter((id) => x.includes(id)) : []);
/** La marca que el aparato escogió al azar. Su huella cambia con cada juego: no se sabe que dos likes son del mismo aparato. */
const aparato = async (juego: string, marca: unknown) => (typeof marca === 'string' && /^[0-9a-f]{32}$/.test(marca) ? `a:${await huella(`${juego} ${marca}`)}` : null);

export class Gustos {
	private listas?: Promise<unknown>;
	private dicho?: { cuando: number; que: Promise<Record<string, number>> };
	constructor(
		private db: Base,
		private reloj: () => number = Date.now
	) {}

	private async q(sql: string, ...v: unknown[]) {
		await (this.listas ??= this.db.batch(TABLAS.map((t) => this.db.prepare(t))).catch((e) => {
			this.listas = undefined;
			throw e;
		}));
		return this.db.prepare(sql).bind(...v);
	}
	private poner = (juego: string, quien: string) => this.q('INSERT OR IGNORE INTO gustos (juego, quien) VALUES (?, ?)', juego, quien);
	private quitar = (juego: string, quien: string) => this.q('DELETE FROM gustos WHERE juego = ? AND quien = ?', juego, quien);

	/** Pone o quita un like, y devuelve cuántos quedan. Con cuenta vale el de la cuenta, y el que hubiera dejado este aparato se va. */
	async gusto(cuenta: string | null, x: unknown, si: unknown, marca: unknown) {
		const juego = juegoDe(x), a = await aparato(juego, marca), quien = cuenta ? `c:${cuenta}` : a;
		if (!quien) throw new Malo(400, 'Falta saber de qué aparato es ese like.');
		const pasos = [await (si === true ? this.poner(juego, quien) : this.quitar(juego, quien))];
		if (cuenta && a) pasos.push(await this.quitar(juego, a));
		await this.db.batch(pasos);
		this.dicho = undefined;
		return (await (await this.q('SELECT n FROM gustos_total WHERE juego = ?', juego)).first<{ n: number }>())?.n ?? 0;
	}
	async favorito(cuenta: string, x: unknown, si: unknown) {
		const juego = juegoDe(x);
		await (await this.q(si === true ? 'INSERT OR IGNORE INTO favoritos (cuenta, juego) VALUES (?, ?)' : 'DELETE FROM favoritos WHERE cuenta = ? AND juego = ?', cuenta, juego)).run();
	}
	/** Al entrar: lo que este aparato tenía sin cuenta pasa a la cuenta, sin contarse dos veces. */
	async juntar(cuenta: string, p: { gustos?: unknown; favoritos?: unknown; marca?: unknown }) {
		const pasos = [];
		for (const j of conocidos(p.gustos)) {
			const a = await aparato(j, p.marca);
			if (a) pasos.push(await this.quitar(j, a));
			pasos.push(await this.poner(j, `c:${cuenta}`));
		}
		for (const j of conocidos(p.favoritos)) pasos.push(await this.q('INSERT OR IGNORE INTO favoritos (cuenta, juego) VALUES (?, ?)', cuenta, j));
		if (pasos.length) await this.db.batch(pasos);
		return this.mios(cuenta);
	}
	async mios(cuenta: string): Promise<Mios> {
		const [g, f] = await Promise.all([
			(await this.q('SELECT juego FROM gustos WHERE quien = ?', `c:${cuenta}`)).all<{ juego: string }>(),
			(await this.q('SELECT juego FROM favoritos WHERE cuenta = ?', cuenta)).all<{ juego: string }>()
		]);
		return { gustos: g.results.map((x) => x.juego), favoritos: f.results.map((x) => x.juego) };
	}
	async borrar(cuenta: string) {
		await this.db.batch([await this.q('DELETE FROM gustos WHERE quien = ?', `c:${cuenta}`), await this.q('DELETE FROM favoritos WHERE cuenta = ?', cuenta)]);
	}

	/** Los likes de cada juego, siempre los de verdad. Se leen de la base una vez por minuto; un juego sin likes no sale. */
	cuantos() {
		const t = this.reloj();
		if (this.dicho && t - this.dicho.cuando < 60_000) return this.dicho.que;
		const que = (async () => {
			const r = await (await this.q('SELECT juego, n FROM gustos_total WHERE n > 0')).all<{ juego: string; n: number }>();
			return Object.fromEntries(r.results.map((x) => [x.juego, x.n]));
		})();
		this.dicho = { cuando: t, que };
		que.catch(() => (this.dicho = undefined));
		return que;
	}
}

let casa: Gustos | undefined;
/** La misma para todas las rutas: así un like recién dado se ve de una vez en el total. */
export const likes = (db: Base) => (casa ??= new Gustos(db));
