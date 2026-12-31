// Cuánta gente juega cada juego: totales por día y quién juega ahora, sin saber quién es nadie.
// Los avisos los manda static/latido.js. Lo que se guarda está dicho en /privacidad: si cambia aquí,
// cambia allá.
import { huella, type Base } from '#lib/cuenta/cuentas.ts';
import { juegos } from '#lib/juegos.ts';
import { diaDe, DIAS, MINIMO, type Dia, type Publico, type Resumen } from './comun.ts';

/**
 * Avisos que se aceptan por día entre todos los juegos. El plan gratis de Cloudflare da 100.000 pedidos y
 * 100.000 filas escritas por día para toda la cuenta, y de ahí comen también las salas de los juegos y las
 * cuentas. Un aviso gasta un pedido y hasta tres filas; el día de aquí es el de Panamá y el de Cloudflare
 * el de Londres, así que en el peor caso caen dos topes en uno: 30.000 pedidos y 90.000 filas.
 */
export const TOPE = 15_000;
/** «Ahora» son los últimos cinco minutos, en casillas de quince segundos que se van reusando. */
const CASILLA = 15_000, CASILLAS = 20;

const TABLAS = [
	`CREATE TABLE IF NOT EXISTS youtube (dia TEXT PRIMARY KEY, inicios INTEGER NOT NULL) WITHOUT ROWID`,
	`CREATE TABLE IF NOT EXISTS dias (dia TEXT NOT NULL, juego TEXT NOT NULL, personas INTEGER NOT NULL, partidas INTEGER NOT NULL, avisos INTEGER NOT NULL, PRIMARY KEY (dia, juego)) WITHOUT ROWID`,
	`CREATE TABLE IF NOT EXISTS ahora (juego TEXT NOT NULL, casilla INTEGER NOT NULL, tanda INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (juego, casilla)) WITHOUT ROWID`,
	`CREATE TABLE IF NOT EXISTS totales (juego TEXT PRIMARY KEY, partidas INTEGER NOT NULL, desde TEXT NOT NULL) WITHOUT ROWID`
];

/** La cuenta que puede ver /numeros: la huella de su número interno, que por sí sola no abre nada. */
const DUENO = 'lxUO9smL9B4Z6-s9lVIRHEZKW8h6ZvKgSs17Fu84fg4';
export const esDueno = async (cuenta: string, dueno = DUENO) => (await huella(cuenta)) === dueno;

export interface Aviso {
	juego: string;
	/** Está jugando en este momento. Al cerrar la página puede llegar uno que solo trae partidas. */
	jugando: boolean;
	/** El primero de hoy en ese navegador. */
	persona: boolean;
	partidas: number;
	youtube?: boolean;
}
/** Revisa lo que llega de afuera: solo entra lo que tiene la forma exacta. */
export function leerAviso(x: string): Aviso | null {
	const youtube = x.endsWith(' yt');
	if (youtube) x = x.slice(0, -3);
	const p = x.match(/^([a-z]{3,20}) ([01]) ([01]) (\d{1,2})$/);
	if (!p || +p[4] > 20 || !juegos.some((j) => j.id === p[1]) || (p[3] === '1' && p[2] === '0')) return null;
	if (youtube && (p[1] !== 'pumzaka' || !+p[4])) return null;
	return { ...(youtube ? { youtube } : {}), juego: p[1], jugando: p[2] === '1', persona: p[3] === '1', partidas: +p[4] };
}

export class Numeros {
	private listas?: Promise<unknown>;
	private dicho?: { cuando: number; que: Promise<{ publico: Publico; lleno: boolean }> };
	constructor(
		private db: Base,
		private reloj: () => number = Date.now,
		private tope = TOPE
	) {}

	private async q(sql: string, ...v: unknown[]) {
		await (this.listas ??= this.db.batch(TABLAS.map((t) => this.db.prepare(t))).catch((e) => {
			this.listas = undefined;
			throw e;
		}));
		return this.db.prepare(sql).bind(...v);
	}
	private async lista<T>(sql: string, ...v: unknown[]) {
		return (await (await this.q(sql, ...v)).all<T>()).results;
	}

	/** Suma un aviso. Devuelve `false` si por hoy ya no caben más. */
	async sumar(a: Aviso) {
		const t = this.reloj(), dia = diaDe(t), tanda = Math.floor(t / CASILLA);
		const cabe = '(SELECT COALESCE(SUM(avisos), 0) FROM dias WHERE dia = ?1)';
		const r = await (
			await this.q(
				`INSERT INTO dias (dia, juego, personas, partidas, avisos) SELECT ?1, ?2, ?3, ?4, 1 WHERE ${cabe} < ?5
				ON CONFLICT (dia, juego) DO UPDATE SET personas = personas + excluded.personas, partidas = partidas + excluded.partidas, avisos = avisos + 1`,
				dia, a.juego, +a.persona, a.partidas, this.tope
			)
		).run();
		if (!r.meta.changes) return false;
		const mas = [];
		if (a.youtube && a.juego === 'pumzaka' && a.partidas) mas.push(await this.q('INSERT INTO youtube (dia, inicios) VALUES (?, 1) ON CONFLICT (dia) DO UPDATE SET inicios = inicios + 1 WHERE inicios < 1000', dia));
		if (a.jugando)
			mas.push(
				await this.q(
					`INSERT INTO ahora (juego, casilla, tanda, n) VALUES (?1, ?2, ?3, 1)
					ON CONFLICT (juego, casilla) DO UPDATE SET n = CASE WHEN tanda = excluded.tanda THEN n + 1 ELSE 1 END, tanda = excluded.tanda`,
					a.juego, tanda % CASILLAS, tanda
				)
			);
		if (a.partidas) mas.push(await this.q('INSERT INTO totales (juego, partidas, desde) VALUES (?1, ?2, ?3) ON CONFLICT (juego) DO UPDATE SET partidas = partidas + excluded.partidas', a.juego, a.partidas, dia));
		if (mas.length) await this.db.batch(mas);
		return true;
	}

	private async ahora() {
		const f = await this.lista<{ juego: string; n: number }>('SELECT juego, SUM(n) AS n FROM ahora WHERE tanda > ? GROUP BY juego', Math.floor(this.reloj() / CASILLA) - CASILLAS);
		return new Map(f.map((x) => [x.juego, x.n]));
	}
	private totales = async () => new Map((await this.lista<{ juego: string; partidas: number; desde: string }>('SELECT juego, partidas, desde FROM totales')).map((x) => [x.juego, x]));
	private async avisos(dia: string) {
		return (await this.lista<{ n: number | null }>('SELECT SUM(avisos) AS n FROM dias WHERE dia = ?', dia))[0]?.n ?? 0;
	}

	/** Se lee de la base una vez por minuto, venga quien venga. */
	publico() {
		const t = this.reloj();
		if (this.dicho && t - this.dicho.cuando < 60_000) return this.dicho.que;
		const que = (async () => {
			const [ahora, totales, avisos] = await Promise.all([this.ahora(), this.totales(), this.avisos(diaDe(t))]);
			const publico: Publico = {};
			for (const { id } of juegos) {
				const n = ahora.get(id) ?? 0, partidas = totales.get(id)?.partidas ?? 0;
				if (n >= MINIMO) publico[id] = { ahora: n, partidas };
				else if (partidas) publico[id] = { partidas };
			}
			return { publico, lleno: avisos >= this.tope };
		})();
		this.dicho = { cuando: t, que };
		que.catch(() => (this.dicho = undefined));
		return que;
	}

	async resumen(): Promise<Resumen> {
		const t = this.reloj(), hoy = diaDe(t);
		const [ahora, totales, avisos, dias] = await Promise.all([
			this.ahora(),
			this.totales(),
			this.avisos(hoy),
			this.lista<Dia>('SELECT dia, juego, personas, partidas FROM dias WHERE dia > ? ORDER BY dia', diaDe(t - DIAS * 86_400_000))
		]);
		return {
			hoy,
			juegos: juegos.map(({ id, nombre }) => ({ id, nombre, ahora: ahora.get(id) ?? 0, partidas: totales.get(id)?.partidas ?? 0, desde: totales.get(id)?.desde ?? null })),
			dias,
			youtube: (await this.lista<{ inicios: number }>('SELECT inicios FROM youtube WHERE dia = ?', hoy))[0]?.inicios ?? 0,
			avisos,
			tope: this.tope
		};
	}
}
