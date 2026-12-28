// Las monedas de los juegos. El saldo vive aquí, nunca en el navegador, y no se guarda como un número:
// siempre es lo que entró menos lo que se gastó, así dos toques a la vez no gastan lo mismo dos veces.
// Las monedas no se sacan, no se regalan y no pasan de una cuenta a otra.
import { catalogo, daMonedas, type JuegoDeCuenta } from './catalogo.ts';
import { COBROS, listo, type Aviso, type Cobrador, type Cobros } from './cobros.ts';
import { Malo, type Base } from './cuentas.ts';

const DIA = 86_400_000;
/** Días para devolver algo comprado con monedas, y cuántas veces seguidas: es para arrepentirse, no para alquilar. */
export const DEVOLVER = { dias: 7, veces: 3, cada: 90 };
/** Lo más que una cuenta puede pagar en treinta días, en centavos. */
export const TOPE_MES = 5000;

const TABLAS = [
	`CREATE TABLE IF NOT EXISTS abonos (ref TEXT PRIMARY KEY, cuenta TEXT NOT NULL, juego TEXT NOT NULL, monedas INTEGER NOT NULL, quitadas INTEGER NOT NULL DEFAULT 0, centavos INTEGER NOT NULL, creada INTEGER NOT NULL)`,
	`CREATE INDEX IF NOT EXISTS abonos_cuenta ON abonos(cuenta)`,
	`CREATE TABLE IF NOT EXISTS cosas (id INTEGER PRIMARY KEY, cuenta TEXT NOT NULL, juego TEXT NOT NULL, cosa TEXT NOT NULL, precio INTEGER NOT NULL, creada INTEGER NOT NULL, devuelta INTEGER, por TEXT)`,
	`CREATE UNIQUE INDEX IF NOT EXISTS cosas_una ON cosas(cuenta, juego, cosa) WHERE devuelta IS NULL`,
	// El arte que no va en el repositorio: con id 'libre' lo ve todo el mundo; con el id de una cosa, su dueño.
	`CREATE TABLE IF NOT EXISTS arte (juego TEXT NOT NULL, id TEXT NOT NULL, datos TEXT NOT NULL, PRIMARY KEY (juego, id))`
];
const SALDO = `(COALESCE((SELECT SUM(monedas - quitadas) FROM abonos WHERE cuenta = ?1 AND juego = ?2), 0) - COALESCE((SELECT SUM(precio) FROM cosas WHERE cuenta = ?1 AND juego = ?2 AND devuelta IS NULL), 0))`;

export interface Vista {
	moneda: [string, string];
	/** Quién cobra, para decirlo antes de pagar. */
	cobra: string;
	/** Si hoy se venden monedas. */
	abierta: boolean;
	paquetes: { id: string; monedas: number; centavos: number }[];
	cosas: { id: string; precio: number }[];
	cuenta: null | {
		saldo: number;
		cosas: { id: string; precio: number; cuando: number; /** Hasta cuándo se puede devolver; 0 si ya no. */ devolverHasta: number }[];
		pagos: { monedas: number; quitadas: number; centavos: number; cuando: number }[];
	};
}

export class Caja {
	private listas?: Promise<unknown>;
	constructor(
		private db: Base,
		private ahora: () => number = Date.now,
		private juegos: readonly JuegoDeCuenta[] = catalogo,
		private cobros: Cobros = COBROS
	) {}
	private async q(sql: string, ...v: unknown[]) {
		await (this.listas ??= this.db.batch(TABLAS.map((t) => this.db.prepare(t))).catch((e) => {
			this.listas = undefined;
			throw e;
		}));
		return this.db.prepare(sql).bind(...v);
	}
	private async correr(sql: string, ...v: unknown[]) {
		return (await (await this.q(sql, ...v)).run()).meta.changes ?? 0;
	}
	private async lista<T>(sql: string, ...v: unknown[]) {
		return (await (await this.q(sql, ...v)).all<T>()).results;
	}
	private de(id: unknown) {
		const j = this.juegos.find((x) => x.id === id);
		if (!j?.monedero) throw new Malo(404, 'Ese juego no tiene tienda.');
		return { juego: j.id, m: j.monedero, j };
	}
	async saldo(cuenta: string, juego: string) {
		return (await this.lista<{ n: number }>(`SELECT ${SALDO} AS n`, cuenta, juego))[0].n;
	}

	// ── Mirar ──
	async vista(cuenta: string | null, id: unknown, llaves: object): Promise<Vista> {
		const { juego, m } = this.de(id);
		const v: Vista = {
			moneda: m.moneda,
			cobra: this.cobros[m.cobra]?.nombre ?? '',
			abierta: daMonedas(m) && !!listo(this.cobros, m.cobra, llaves),
			paquetes: m.paquetes.map(({ id, monedas, centavos }) => ({ id, monedas, centavos })),
			cosas: m.cosas.map(({ id, precio }) => ({ id, precio })),
			cuenta: null
		};
		if (!cuenta) return v;
		const t = this.ahora();
		const [saldo, cosas, pagos] = await Promise.all([
			this.saldo(cuenta, juego),
			this.lista<{ cosa: string; precio: number; creada: number }>('SELECT cosa, precio, creada FROM cosas WHERE cuenta = ? AND juego = ? AND devuelta IS NULL ORDER BY id DESC', cuenta, juego),
			this.lista<{ monedas: number; quitadas: number; centavos: number; creada: number }>('SELECT monedas, quitadas, centavos, creada FROM abonos WHERE cuenta = ? AND juego = ? ORDER BY creada DESC LIMIT 50', cuenta, juego)
		]);
		const hasta = (n: number) => (n + DEVOLVER.dias * DIA > t ? n + DEVOLVER.dias * DIA : 0);
		v.cuenta = {
			saldo,
			cosas: cosas.map((c) => ({ id: c.cosa, precio: c.precio, cuando: c.creada, devolverHasta: hasta(c.creada) })),
			pagos: pagos.map((p) => ({ monedas: p.monedas, quitadas: p.quitadas, centavos: p.centavos, cuando: p.creada }))
		};
		return v;
	}
	/** Lo que sale en la biblioteca, por juego. Solo los que tienen algo. */
	async resumen(cuenta: string) {
		const r: Record<string, { saldo: number; cosas: string[] }> = {};
		const [a, c] = await Promise.all([
			this.lista<{ juego: string; n: number }>('SELECT juego, SUM(monedas - quitadas) AS n FROM abonos WHERE cuenta = ? GROUP BY juego', cuenta),
			this.lista<{ juego: string; cosa: string; precio: number }>('SELECT juego, cosa, precio FROM cosas WHERE cuenta = ? AND devuelta IS NULL ORDER BY id', cuenta)
		]);
		const en = (j: string) => (r[j] ??= { saldo: 0, cosas: [] });
		for (const x of a) en(x.juego).saldo += x.n;
		for (const x of c) {
			en(x.juego).saldo -= x.precio;
			en(x.juego).cosas.push(x.cosa);
		}
		return r;
	}

	// ── Pagar monedas ──
	async pagar(cuenta: string, id: unknown, paquete: unknown, llaves: object) {
		const { juego, m, j } = this.de(id);
		const p = m.paquetes.find((x) => x.id === paquete);
		if (!p) throw new Malo(404, 'Ese paquete no existe.');
		const l = listo(this.cobros, m.cobra, llaves);
		if (!daMonedas(m) || !l) throw new Malo(503, 'Todavía no se venden monedas.');
		const [{ n }] = await this.lista<{ n: number }>('SELECT COALESCE(SUM(centavos), 0) AS n FROM abonos WHERE cuenta = ? AND juego = ? AND quitadas = 0 AND creada > ?', cuenta, juego, this.ahora() - 30 * DIA);
		if (n + p.centavos > TOPE_MES) throw new Malo(403, `Llegaste al tope de $${TOPE_MES / 100} en 30 días. Es para que a nadie se le vaya la mano.`);
		return l.cobro.abrir({ ...p.cobro[m.cobra], cuenta, vuelta: `${j.jugar}?monedas`, atras: `${j.jugar}?tienda` });
	}
	/** Un aviso ya comprobado. Puede venir repetido, tarde o al revés; cada orden cuenta una sola vez. */
	async aviso(cobra: Cobrador, a: Aviso): Promise<'nada' | 'listo' | 'sin dueño'> {
		if (a.que !== 'pagada' && a.que !== 'devuelta') return 'nada';
		const j = this.juegos.find((x) => x.monedero?.paquetes.some((p) => p.cobro[cobra]?.producto === a.producto));
		const p = j?.monedero?.paquetes.find((x) => x.cobro[cobra]?.producto === a.producto);
		// Las compras de otros juegos también avisan: no son de aquí.
		if (!a.producto || !j || !p) return 'nada';
		const ref = `${cobra}:${a.orden}`, monedas = p.monedas * (a.cantidad ?? 1);
		await this.correr('INSERT OR IGNORE INTO abonos (ref, cuenta, juego, monedas, centavos, creada) VALUES (?, ?, ?, ?, ?, ?)', ref, a.cuenta, j.id, monedas, a.centavos, this.ahora());
		if (a.que === 'devuelta') {
			await this.correr('UPDATE abonos SET quitadas = MAX(quitadas, ?) WHERE ref = ?', Math.round(monedas * a.parte), ref);
			const [d] = await this.lista<{ cuenta: string }>('SELECT cuenta FROM abonos WHERE ref = ?', ref);
			if (d.cuenta) await this.cuadrar(d.cuenta, j.id);
		}
		return a.cuenta ? 'listo' : 'sin dueño';
	}
	/** Si se devolvió dinero ya gastado, lo último que se compró regresa a la tienda hasta que el saldo no deba. */
	private async cuadrar(cuenta: string, juego: string) {
		while ((await this.saldo(cuenta, juego)) < 0) {
			if (!(await this.correr(`UPDATE cosas SET devuelta = ?, por = 'reembolso' WHERE id = (SELECT MAX(id) FROM cosas WHERE cuenta = ? AND juego = ? AND devuelta IS NULL AND precio > 0)`, this.ahora(), cuenta, juego))) return;
		}
	}

	// ── Gastar monedas ──
	/** `visto` es el precio que había en pantalla: si cambió, se avisa antes de gastar. */
	async canjear(cuenta: string, id: unknown, cosa: unknown, visto: unknown) {
		const { juego, m } = this.de(id);
		const c = m.cosas.find((x) => x.id === cosa);
		if (!c) throw new Malo(404, 'Eso no se vende aquí.');
		if (visto !== c.precio) throw new Malo(409, `El precio cambió: ahora cuesta ${c.precio}.`);
		// Mirar el saldo y gastar es una sola orden: no hay hueco entre las dos.
		const bien = await this.correr(`INSERT INTO cosas (cuenta, juego, cosa, precio, creada) SELECT ?1, ?2, ?3, ?4, ?5 WHERE ${SALDO} >= ?4 AND NOT EXISTS (SELECT 1 FROM cosas WHERE cuenta = ?1 AND juego = ?2 AND cosa = ?3 AND devuelta IS NULL)`, cuenta, juego, c.id, c.precio, this.ahora());
		if (bien) return;
		const s = await this.saldo(cuenta, juego);
		throw s < c.precio && !(await this.tiene(cuenta, juego, c.id)) ? new Malo(402, `Te faltan ${c.precio - s} ${m.moneda[1]}.`) : new Malo(409, 'Esa ya es tuya.');
	}
	private async tiene(cuenta: string, juego: string, cosa: string) {
		return !!(await this.lista('SELECT 1 FROM cosas WHERE cuenta = ? AND juego = ? AND cosa = ? AND devuelta IS NULL', cuenta, juego, cosa)).length;
	}
	/** Regresa las monedas, no el dinero: eso lo hace una persona desde quien cobra. */
	async devolver(cuenta: string, id: unknown, cosa: unknown) {
		const { juego } = this.de(id);
		const t = this.ahora(), una = String(cosa ?? '');
		const bien = await this.correr(
			`UPDATE cosas SET devuelta = ?4, por = 'persona' WHERE cuenta = ?1 AND juego = ?2 AND cosa = ?3 AND devuelta IS NULL AND creada > ?5 AND (SELECT COUNT(*) FROM cosas WHERE cuenta = ?1 AND juego = ?2 AND por = 'persona' AND devuelta > ?6) < ?7`,
			cuenta, juego, una, t, t - DEVOLVER.dias * DIA, t - DEVOLVER.cada * DIA, DEVOLVER.veces
		);
		if (bien) return;
		const [c] = await this.lista<{ creada: number }>('SELECT creada FROM cosas WHERE cuenta = ? AND juego = ? AND cosa = ? AND devuelta IS NULL', cuenta, juego, una);
		if (!c) throw new Malo(404, 'Eso no lo tienes.');
		throw new Malo(403, c.creada <= t - DEVOLVER.dias * DIA ? `Ya pasaron los ${DEVOLVER.dias} días para devolverla.` : `Ya devolviste ${DEVOLVER.veces} en ${DEVOLVER.cada} días. Escríbenos y lo vemos.`);
	}

	// ── El arte ──
	/** Sin cuenta, lo que ve todo el mundo; con cuenta, solo lo que compró. */
	async arte(cuenta: string | null, id: unknown): Promise<Record<string, string>> {
		const { juego } = this.de(id);
		const l = cuenta
			? await this.lista<{ id: string; datos: string }>('SELECT a.id, a.datos FROM arte a JOIN cosas c ON c.juego = a.juego AND c.cosa = a.id WHERE a.juego = ? AND c.cuenta = ? AND c.devuelta IS NULL', juego, cuenta)
			: await this.lista<{ id: string; datos: string }>(`SELECT id, datos FROM arte WHERE juego = ? AND id = 'libre'`, juego);
		return Object.fromEntries(l.map((a) => [a.id, a.datos]));
	}
	/** Se va todo menos el pago, que queda sin dueño: hace falta si después hay un reembolso. */
	async borrar(cuenta: string) {
		await this.db.batch([await this.q('DELETE FROM cosas WHERE cuenta = ?', cuenta), await this.q(`UPDATE abonos SET cuenta = '' WHERE cuenta = ?`, cuenta)]);
	}
}
