// Los juegos que se compran enteros, los cobre quien los cobre. Lo que se pagó con Polar sigue en la tabla
// `compras`, con su clave (cuentas.ts); lo que llega por aviso firmado queda aquí, amarrado a la cuenta.
import type { Caja } from './caja.ts';
import { catalogo, type JuegoDeCuenta } from './catalogo.ts';
import { COBROS, listo, type Aviso, type Cobrador, type Cobros } from './cobros.ts';
import { Malo, type Base } from './cuentas.ts';

const TABLAS = [
	`CREATE TABLE IF NOT EXISTS ordenes (ref TEXT PRIMARY KEY, juego TEXT NOT NULL, cuenta TEXT NOT NULL, centavos INTEGER NOT NULL, sobran INTEGER NOT NULL DEFAULT 0, ensayo INTEGER NOT NULL DEFAULT 0, creada INTEGER NOT NULL, devuelta INTEGER)`,
	`CREATE INDEX IF NOT EXISTS ordenes_cuenta ON ordenes(cuenta)`,
	// Quién puede pagar con alguien que todavía no se ofrece al público, y con su modo de prueba.
	`CREATE TABLE IF NOT EXISTS probadores (cuenta TEXT PRIMARY KEY)`,
	// A quién se le abre un juego completo sin pagarlo. Va por correo para poder invitar a quien aún no tiene
	// cuenta. Los correos se anotan en la base, nunca en este repo.
	`CREATE TABLE IF NOT EXISTS invitados (correo TEXT NOT NULL COLLATE NOCASE, juego TEXT NOT NULL, PRIMARY KEY (correo, juego)) WITHOUT ROWID`
];

/** Si la cuenta ?3 ya tiene el juego ?2, lo haya pagado con quien sea. */
const TIENE = `(EXISTS (SELECT 1 FROM ordenes WHERE cuenta = ?3 AND juego = ?2 AND devuelta IS NULL) OR EXISTS (SELECT 1 FROM compras WHERE cuenta = ?3 AND juego = ?2))`;

/**
 * Le pasa cada aviso a quien le toca: juegos enteros o monedas. Lo pagado con el modo de prueba solo le
 * llega a un probador: si ese modo se queda encendido por descuido, nadie se lleva nada gratis.
 */
export async function repartir(cobra: Cobrador, avisos: Aviso[], ventas: Ventas, caja: Pick<Caja, 'aviso'>) {
	const que: string[] = [];
	for (const a of avisos) {
		if ('ensayo' in a && a.ensayo && !(await ventas.prueba(a.cuenta))) {
			que.push('ensayo');
			continue;
		}
		const v = await ventas.aviso(cobra, a), r = v === 'nada' ? await caja.aviso(cobra, a) : v;
		if (r === 'sin dueño') console.error('pago sin dueño', cobra, 'orden' in a && a.orden);
		que.push(r);
	}
	return que;
}

export class Ventas {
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
	private async hay(sql: string, ...v: unknown[]) {
		return !!(await (await this.q(sql, ...v)).first());
	}
	prueba(cuenta: string) {
		return this.hay('SELECT 1 FROM probadores WHERE cuenta = ?', cuenta);
	}

	/** Los juegos que esta cuenta pagó y no devolvió. */
	async de(cuenta: string) {
		return (await (await this.q('SELECT DISTINCT juego FROM ordenes WHERE cuenta = ? AND devuelta IS NULL', cuenta)).all<{ juego: string }>()).results.map((x) => x.juego);
	}
	/** Los juegos que se le abrieron a esta cuenta por invitación. No cuentan como comprados: los puede comprar igual. */
	async invitado(cuenta: string) {
		return (await (await this.q('SELECT i.juego FROM cuentas c JOIN invitados i ON i.correo = c.correo WHERE c.id = ?', cuenta)).all<{ juego: string }>()).results.map((x) => x.juego);
	}
	/** La página para pagar. `con` pide a alguien en particular: si no es quien cobra hoy, solo para probadores. */
	async pagar(cuenta: string, id: unknown, llaves: object, con?: unknown) {
		const j = this.juegos.find((x) => x.id === id), v = j?.venta;
		const cobra = typeof con === 'string' && con ? con : v?.cobra;
		// En pausa no paga nadie. La excepción es un probador que pide por su nombre a quien tiene modo de prueba, que
		// es quien manda avisos firmados: así se ensaya un juego antes de venderlo. Con Polar no hay ensayo.
		const ensaya = !!con && !!cobra && Object.hasOwn(this.cobros, cobra) && !!this.cobros[cobra].secreto;
		const cerrada = !v?.abierta || v.pronto || cobra !== v.cobra;
		if (!j || !v || !cobra || (v.pronto && !ensaya) || (cerrada && !(await this.prueba(cuenta)))) throw new Malo(404, 'Ese juego no está a la venta.');
		if (await this.hay(`SELECT 1 WHERE ?1 = ?1 AND ${TIENE}`, 0, j.id, cuenta)) throw new Malo(409, 'Ese juego ya es tuyo.');
		const l = listo(this.cobros, cobra, llaves), c = Object.hasOwn(v.cobro, cobra) ? v.cobro[cobra] : undefined;
		if (!l || !c?.pago || !c.producto) throw new Malo(503, 'Ahora mismo no se puede pagar. Prueba en un momento.');
		return l.cobro.abrir({ ...c, cuenta, vuelta: `/cuenta?gracias=${j.id}&por=${cobra}`, atras: '/cuenta' });
	}
	/** Un aviso ya comprobado. Puede venir repetido, tarde o al revés: cada orden cuenta una vez y lo devuelto no revive. */
	async aviso(cobra: Cobrador, a: Aviso): Promise<'nada' | 'listo' | 'sin dueño'> {
		if (a.que !== 'pagada' && a.que !== 'devuelta') return 'nada';
		const j = a.producto && this.juegos.find((x) => x.venta?.cobro[cobra]?.producto === a.producto);
		if (!j) return 'nada';
		const ref = `${cobra}:${a.orden}`, t = this.ahora();
		const cuenta = a.cuenta && (await this.hay('SELECT 1 FROM cuentas WHERE id = ?', a.cuenta)) ? a.cuenta : '';
		// Un juego se tiene una sola vez: si pagó dos copias, o ya lo tenía, `sobran` dice cuántas hay que devolver.
		const nueva = (await (await this.q(
			`INSERT OR IGNORE INTO ordenes (ref, juego, cuenta, centavos, ensayo, creada, sobran) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7 - CASE WHEN ?3 <> '' AND ${TIENE} THEN 0 ELSE 1 END`,
			ref, j.id, cuenta, a.centavos, a.ensayo ? 1 : 0, t, a.cantidad ?? 1
		)).run()).meta.changes;
		if (nueva && a.que === 'pagada' && (await this.hay('SELECT 1 FROM ordenes WHERE ref = ? AND sobran > 0', ref))) console.error('pago de más', ref);
		// Un juego no se devuelve por partes: con cualquier devolución se cierra.
		if (a.que === 'devuelta') await (await this.q('UPDATE ordenes SET devuelta = COALESCE(devuelta, ?) WHERE ref = ?', t, ref)).run();
		return cuenta ? 'listo' : 'sin dueño';
	}
	/** El pago queda sin dueño: hace falta si después hay un reembolso o la persona escribe para recuperarlo. */
	async borrar(cuenta: string) {
		await this.db.batch([
			await this.q(`UPDATE ordenes SET cuenta = '' WHERE cuenta = ?`, cuenta),
			await this.q('DELETE FROM probadores WHERE cuenta = ?', cuenta),
			// Quien borra su cuenta borra también su correo de aquí.
			await this.q('DELETE FROM invitados WHERE correo = (SELECT correo FROM cuentas WHERE id = ?)', cuenta)
		]);
	}
}
