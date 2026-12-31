// Los ninarios, la moneda de la cuenta: una sola para todos los juegos. El saldo vive aquí, nunca en el navegador, y no se guarda como un número:
// siempre es lo que entró menos lo que se gastó, así dos toques a la vez no gastan lo mismo dos veces.
// Las monedas no se sacan, no se regalan y no pasan de una cuenta a otra.
import { catalogo, daMonedas, NINARIOS, type JuegoDeCuenta, type Moneda, type Pase, type Premio } from './catalogo.ts';
import { COBROS, listo, type Aviso, type Cobrador, type Cobros } from './cobros.ts';
import { Malo, type Base } from './cuentas.ts';

// Medianoche de Panamá. Quien compró antes puede recoger Fundador después.
const FIN_FUNDADOR = Date.parse('2028-01-01T05:00:00Z');
const DIA = 86_400_000;
/** Días para devolver algo comprado con monedas, y cuántas veces seguidas: es para arrepentirse, no para alquilar. */
export const DEVOLVER = { dias: 7, veces: 3, cada: 90 };
/** Lo más que una cuenta puede pagar en treinta días, en centavos. */
export const TOPE_MES = 5000;

// `abonos.juego` va vacío en lo que se pagó, porque sirve en cualquier juego, y dice cuál en lo que regaló un pase.
const TABLAS = [
	`CREATE TABLE IF NOT EXISTS pases_directos (ref TEXT PRIMARY KEY, cuenta TEXT NOT NULL, juego TEXT NOT NULL, pase TEXT NOT NULL, devuelto INTEGER NOT NULL)`,
	`CREATE INDEX IF NOT EXISTS pases_directos_cuenta ON pases_directos(cuenta, juego, pase, devuelto)`,
	`CREATE TABLE IF NOT EXISTS abonos (ref TEXT PRIMARY KEY, cuenta TEXT NOT NULL, juego TEXT NOT NULL, monedas INTEGER NOT NULL, quitadas INTEGER NOT NULL DEFAULT 0, centavos INTEGER NOT NULL, creada INTEGER NOT NULL)`,
	`CREATE INDEX IF NOT EXISTS abonos_cuenta ON abonos(cuenta)`,
	`CREATE TABLE IF NOT EXISTS cosas (id INTEGER PRIMARY KEY, cuenta TEXT NOT NULL, juego TEXT NOT NULL, cosa TEXT NOT NULL, precio INTEGER NOT NULL, creada INTEGER NOT NULL, devuelta INTEGER, por TEXT)`,
	`CREATE UNIQUE INDEX IF NOT EXISTS cosas_una ON cosas(cuenta, juego, cosa) WHERE devuelta IS NULL`,
	// El arte que no va en el repositorio: con id 'libre' lo ve todo el mundo; con el id de una cosa, su dueño.
	`CREATE TABLE IF NOT EXISTS arte (juego TEXT NOT NULL, id TEXT NOT NULL, datos TEXT NOT NULL, PRIMARY KEY (juego, id))`
];
/** Las monedas que salieron de un pase no son pagos: se reconocen por su referencia. */
const DE_PASE = `ref GLOB 'pase-*'`;
const SALDO = `(COALESCE((SELECT SUM(monedas - quitadas) FROM abonos WHERE cuenta = ?1), 0) - COALESCE((SELECT SUM(precio) FROM cosas WHERE cuenta = ?1 AND devuelta IS NULL), 0))`;

/** Lo que se ve de la moneda sin tener cuenta. */
export interface VistaMoneda {
	moneda: [string, string];
	/** Quién cobra, para decirlo antes de pagar. */
	cobra: string;
	/** Si hoy se venden monedas. */
	abierta: boolean;
	paquetes: { id: string; monedas: number; centavos: number }[];
}
export interface Vista extends VistaMoneda {
	cosas: { id: string; precio: number }[];
	pase: null | VistaPase;
	cuenta: null | {
		saldo: number;
		cosas: { id: string; precio: number; cuando: number; /** Hasta cuándo se puede devolver; 0 si ya no. */ devolverHasta: number }[];
		pagos: { monedas: number; quitadas: number; centavos: number; cuando: number }[];
	};
}

/** Con qué referencia se abonan las monedas de un premio: una sola vez por cuenta, día y fila. */
const refDe = (p: Pase, k: string, cuenta: string) => `${p.id}:${k}:${cuenta}`;

export interface VistaPase {
	id: string;
	nombre: string;
	precio: number;
	/** El calendario entero, siempre a la vista. */
	dias: readonly (readonly [Premio, Premio?])[];
	/** Qué día va: 0 si no ha empezado, y más que los días que hay si ya terminó. */
	hoy: number;
	desde: number;
	hasta: number;
	tiene: boolean;
	directo?: boolean;
	/** `p3` es el premio del pase del día 3 y `l3` el libre. */
	recogidos: string[];
	/** Lo que se puede recoger ya. */
	listos: string[];
}
type Mia = { cosa: string; precio: number; creada: number };

export class Caja {
	private listas?: Promise<unknown>;
	constructor(
		private db: Base,
		private ahora: () => number = Date.now,
		private juegos: readonly JuegoDeCuenta[] = catalogo,
		private cobros: Cobros = COBROS,
		private moneda: Moneda = NINARIOS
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
		if (!j?.tienda) throw new Malo(404, 'Ese juego no tiene tienda.');
		return { juego: j.id, m: j.tienda };
	}
	async saldo(cuenta: string) {
		return (await this.lista<{ n: number }>(`SELECT ${SALDO} AS n`, cuenta))[0].n;
	}
	mirarMoneda(llaves: object): VistaMoneda {
		const m = this.moneda;
		return {
			moneda: m.nombre,
			cobra: this.cobros[m.cobra]?.nombre ?? '',
			abierta: daMonedas(m) && !!listo(this.cobros, m.cobra, llaves),
			paquetes: m.paquetes.map(({ id, monedas, centavos }) => ({ id, monedas, centavos }))
		};
	}

	// ── Mirar ──
	async vista(cuenta: string | null, id: unknown, llaves: object): Promise<Vista> {
		const { juego, m } = this.de(id);
		const v: Vista = {
			...this.mirarMoneda(llaves),
			cosas: m.cosas.map(({ id, precio }) => ({ id, precio })),
			pase: this.enTurno((m.pases ?? []).map((p) => this.mirarPase(p, '', [], []))),
			cuenta: null
		};
		if (!cuenta) return v;
		const t = this.ahora();
		const [saldo, [cosas, refs], pagos] = await Promise.all([
			this.saldo(cuenta),
			this.loMio(cuenta, juego),
			this.lista<{ monedas: number; quitadas: number; centavos: number; creada: number }>(`SELECT monedas, quitadas, centavos, creada FROM abonos WHERE cuenta = ? AND NOT ${DE_PASE} ORDER BY creada DESC LIMIT 50`, cuenta)
		]);
		v.pase = this.enTurno((m.pases ?? []).map((p) => this.mirarPase(p, cuenta, cosas, refs)));
		if (v.pase && !v.pase.tiene && v.pase.hoy > 0 && v.pase.hoy <= v.pase.dias.length && m.pases?.find((p) => p.id === v.pase?.id)?.directo?.abierto && listo(this.cobros, 'tebex', llaves)) v.pase.directo = true;
		// Un premio no se devuelve, y el pase solo antes de recoger el primero.
		const fijo = (c: Mia) => !c.precio || (v.pase?.id === c.cosa && v.pase.recogidos.some((k) => k[0] === 'p'));
		const hasta = (c: Mia) => (!fijo(c) && c.creada + DEVOLVER.dias * DIA > t ? c.creada + DEVOLVER.dias * DIA : 0);
		v.cuenta = {
			saldo,
			cosas: cosas.map((c) => ({ id: c.cosa, precio: c.precio, cuando: c.creada, devolverHasta: hasta(c) })),
			pagos: pagos.map((p) => ({ monedas: p.monedas, quitadas: p.quitadas, centavos: p.centavos, cuando: p.creada }))
		};
		return v;
	}
	/** Lo que tiene una cuenta, y las referencias de las monedas que le dio un pase. */
	private loMio(cuenta: string, juego: string) {
		return Promise.all([
			this.lista<Mia>('SELECT cosa, precio, creada FROM cosas WHERE cuenta = ? AND juego = ? AND devuelta IS NULL ORDER BY id DESC', cuenta, juego),
			this.lista<{ ref: string }>(`SELECT ref FROM abonos WHERE cuenta = ? AND juego = ? AND quitadas = 0 AND ${DE_PASE}`, cuenta, juego).then((l) => l.map((x) => x.ref))
		]);
	}

	// ── El pase ──
	/** Los días los cuenta este reloj, no el del navegador. Lo que no se recogió un día sigue ahí al siguiente. */
	private mirarPase(p: Pase, cuenta: string, cosas: readonly Mia[], refs: readonly string[]): VistaPase | null {
		if (!p.desde) return null;
		const desde = Date.parse(`${p.desde}T05:00:00Z`), hasta = p.permanente ? 0 : desde + p.dias.length * DIA;
		const dia = Math.max(0, Math.floor((this.ahora() - desde) / DIA) + 1);
		const hoy = p.permanente ? Math.min(dia, p.dias.length) : dia;
		const mias = new Set(cosas.map((c) => c.cosa)), dadas = new Set(refs), tiene = mias.has(p.id);
		const recogidos: string[] = [], listos: string[] = [];
		const compra = cosas.find(c => c.cosa === p.id);
		const dias: Pase['dias'] = p.id === 'pase-1' && p.dias[0]?.[0] === 'pinta-21' && (compra?.creada ?? this.ahora()) >= FIN_FUNDADOR
			? [[50, p.dias[0][1]], ...p.dias.slice(1)] : p.dias;
		dias.forEach((d, i) =>
			d.forEach((q, libre) => {
				if (q === undefined) return;
				const k = `${libre ? 'l' : 'p'}${i + 1}`;
				if (typeof q === 'number' ? dadas.has(refDe(p, k, cuenta)) : mias.has(q)) recogidos.push(k);
				// Al terminar, quien compró el pase todavía recoge todo lo suyo.
				else if (cuenta && i < hoy && (tiene || (libre && hoy <= p.dias.length))) listos.push(k);
			})
		);
		return { id: p.id, nombre: p.nombre, precio: p.precio, dias, hoy, desde, hasta, tiene, recogidos, listos };
	}
	/** Cuál se enseña: uno viejo con premios comprados sin recoger; si no, el último que empezó; si no, el que viene. */
	private enTurno(l: readonly (VistaPase | null)[]) {
		const v = l.filter((p) => !!p);
		return v.find((p) => p.hoy > p.dias.length && p.listos.length) ?? v.findLast((p) => p.hoy > 0) ?? v[0] ?? null;
	}
	/** Entrega todo lo que esté listo. Repetirlo no da nada de más. */
	async recoger(cuenta: string, id: unknown) {
		const { juego, m } = this.de(id);
		const [cosas, refs] = await this.loMio(cuenta, juego);
		const t = this.ahora();
		// Lo del pase se entrega solo si todavía es suyo: lo mira la misma orden.
		const si = `WHERE ?5 = 0 OR EXISTS (SELECT 1 FROM cosas WHERE cuenta = ?1 AND juego = ?2 AND cosa = ?6 AND devuelta IS NULL)`;
		const da = (m.pases ?? []).flatMap((p) => {
			const vista = this.mirarPase(p, cuenta, cosas, refs);
			if (!vista) return [];
			return vista.listos.map((k) => {
				const dePago = k[0] === 'p' ? 1 : 0;
				const premio = vista.dias[+k.slice(1) - 1][dePago ? 0 : 1]!;
				return typeof premio === 'number'
					? this.q(`INSERT INTO abonos (ref, cuenta, juego, monedas, centavos, creada) SELECT ?7, ?1, ?2, ?3, 0, ?4 ${si} ON CONFLICT (ref) DO UPDATE SET quitadas = 0`, cuenta, juego, premio, t, dePago, p.id, refDe(p, k, cuenta))
					: this.q(`INSERT OR IGNORE INTO cosas (cuenta, juego, cosa, precio, creada, por) SELECT ?1, ?2, ?3, 0, ?4, CASE ?5 WHEN 1 THEN ?6 END ${si}`, cuenta, juego, premio, t, dePago, p.id);
			});
		});
		if (!da.length) throw new Malo(409, 'Ya recogiste todo lo de hoy.');
		await this.db.batch(await Promise.all(da));
	}
	private pasesUsados([cosas, refs]: [Mia[], string[]], cuenta: string, pases: readonly Pase[]) {
		return pases.filter((p) => this.mirarPase(p, cuenta, cosas, refs)?.recogidos.some((k) => k[0] === 'p')).map((p) => p.id);
	}
	/** Sin el pase no quedan sus premios. Los libres sí. */
	private async quitarPase(cuenta: string, juego: string, p: Pase) {
		await this.correr(`UPDATE cosas SET devuelta = ?, por = 'reembolso' WHERE cuenta = ? AND juego = ? AND por = ? AND devuelta IS NULL`, this.ahora(), cuenta, juego, p.id);
		await this.correr('UPDATE abonos SET quitadas = monedas WHERE cuenta = ? AND juego = ? AND ref GLOB ?', cuenta, juego, `${p.id}:p*`);
	}

	/** Lo que sale en la cuenta: el saldo, que es uno solo, y lo comprado en cada juego. */
	async resumen(cuenta: string) {
		const [saldo, l] = await Promise.all([this.saldo(cuenta), this.lista<{ juego: string; cosa: string }>('SELECT juego, cosa FROM cosas WHERE cuenta = ? AND devuelta IS NULL ORDER BY id', cuenta)]);
		const cosas: Record<string, string[]> = {};
		for (const x of l) (cosas[x.juego] ??= []).push(x.cosa);
		return { saldo, cosas };
	}

	// ── Pagar monedas ──
	/**
	 * La página para pagar un paquete. `id` es el juego desde cuya tienda se paga, para volver ahí; sin él se vuelve a
	 * la cuenta. `ensaya`: es un probador, que puede pagar antes de que se venda.
	 */
	async pagar(cuenta: string, id: unknown, paquete: unknown, llaves: object, ensaya = false) {
		const m = this.moneda, j = id ? this.juegos.find((x) => x.id === this.de(id).juego) : undefined;
		const pase = j?.tienda?.pases?.find((p) => p.id === paquete);
		if (j && pase) {
			const d = pase.directo, va = this.mirarPase(pase, cuenta, [], []), l = listo(this.cobros, 'tebex', llaves);
			if (!cuenta || !d?.abierto || !d.paquete || !va || !(va.hoy > 0 && va.hoy <= pase.dias.length) || !l) throw new Malo(503, 'Ese pase no está abierto.');
			if (await this.tiene(cuenta, j.id, pase.id)) throw new Malo(409, 'Ya tienes el pase.');
			return l.cobro.abrir({ pago: d.paquete, producto: d.paquete, cuenta, vuelta: j.jugar + '?tienda', atras: j.jugar + '?tienda' });
		}
		const p = m.paquetes.find((x) => x.id === paquete);
		if (!p) throw new Malo(404, 'Ese paquete no existe.');
		const l = listo(this.cobros, m.cobra, llaves), c = p.cobro[m.cobra];
		if (!(ensaya || daMonedas(m)) || !l || !c?.pago || !c.producto) throw new Malo(503, `Todavía no se venden ${m.nombre[1]}.`);
		const [{ n }] = await this.lista<{ n: number }>('SELECT COALESCE(SUM(centavos), 0) AS n FROM abonos WHERE cuenta = ? AND quitadas = 0 AND creada > ?', cuenta, this.ahora() - 30 * DIA);
		if (n + p.centavos > TOPE_MES) throw new Malo(403, `Llegaste al tope de $${TOPE_MES / 100} en 30 días. Es para que a nadie se le vaya la mano.`);
		// Al volver a la cuenta, el saldo de antes dice si ya llegaron.
		const [vuelta, atras] = j ? [`${j.jugar}?monedas`, `${j.jugar}?tienda`] : [`/cuenta?tenia=${await this.saldo(cuenta)}`, '/cuenta'];
		return l.cobro.abrir({ ...c, cuenta, vuelta, atras });
	}
	/** Un aviso ya comprobado. Puede venir repetido, tarde o al revés; cada orden cuenta una sola vez. */
	async aviso(cobra: Cobrador, a: Aviso): Promise<'nada' | 'listo' | 'sin dueño'> {
		if (a.que !== 'pagada' && a.que !== 'devuelta') return 'nada';
		// Un pago directo comparte el derecho de juego con el canje, pero nunca suma ninarios.
		if (cobra === 'tebex' && a.producto) for (const j of this.juegos) {
			const pase = j.tienda?.pases?.find((p) => p.directo?.paquete === a.producto);
			if (!pase) continue;
			if (!a.cuenta || !a.orden) return 'sin dueño';
			const ref = cobra + ':' + a.orden, baja = a.que === 'devuelta' && a.parte >= 1;
			const datos = [a.cuenta, j.id, pase.id] as const;
			const activo = 'SELECT 1 FROM pases_directos WHERE cuenta = ?1 AND juego = ?2 AND pase = ?3 AND devuelto = 0';
			// El reembolso total prevalece aunque llegue antes que el pago. No se toca un canje con saldo.
			await this.db.batch([
				await this.q(`INSERT INTO pases_directos VALUES (?, ?, ?, ?, ?) ON CONFLICT(ref) DO UPDATE SET devuelto = MAX(devuelto, excluded.devuelto) WHERE cuenta = excluded.cuenta AND juego = excluded.juego AND pase = excluded.pase`, ref, ...datos, Number(baja)),
				await this.q(`INSERT OR IGNORE INTO cosas (cuenta, juego, cosa, precio, creada, por) SELECT ?1, ?2, ?3, 0, ?4, 'directo' WHERE EXISTS (${activo})`, ...datos, a.que === 'pagada' ? a.fechaAviso ?? this.ahora() : this.ahora()),
				await this.q(`UPDATE cosas SET devuelta = ?4 WHERE cuenta = ?1 AND juego = ?2 AND cosa = ?3 AND por = 'directo' AND devuelta IS NULL AND NOT EXISTS (${activo})`, ...datos, this.ahora())
			]);
			if (baja && !(await this.tiene(...datos))) {
				await this.quitarPase(a.cuenta, j.id, pase);
				await this.cuadrar(a.cuenta);
			}
			return 'listo';
		}
		const p = a.producto && this.moneda.paquetes.find((x) => x.cobro[cobra]?.producto === a.producto);
		// Los juegos enteros también avisan: no son de aquí.
		if (!p) return 'nada';
		const ref = `${cobra}:${a.orden}`, monedas = p.monedas * (a.cantidad ?? 1);
		await this.correr('INSERT OR IGNORE INTO abonos (ref, cuenta, juego, monedas, centavos, creada) VALUES (?, ?, \'\', ?, ?, ?)', ref, a.cuenta, monedas, a.centavos, this.ahora());
		if (a.que === 'devuelta') {
			await this.correr('UPDATE abonos SET quitadas = MAX(quitadas, ?) WHERE ref = ?', Math.round(monedas * a.parte), ref);
			const [d] = await this.lista<{ cuenta: string }>('SELECT cuenta FROM abonos WHERE ref = ?', ref);
			if (d.cuenta) await this.cuadrar(d.cuenta);
		}
		return a.cuenta ? 'listo' : 'sin dueño';
	}
	/** Si se devolvió dinero ya gastado, lo último que se compró, en el juego que sea, regresa a la tienda hasta que el saldo no deba. */
	private async cuadrar(cuenta: string) {
		while ((await this.saldo(cuenta)) < 0) {
			const [x] = await this.lista<{ id: number; juego: string; cosa: string }>('SELECT id, juego, cosa FROM cosas WHERE cuenta = ? AND devuelta IS NULL AND precio > 0 ORDER BY id DESC LIMIT 1', cuenta);
			if (!x) return;
			await this.correr(`UPDATE cosas SET devuelta = ?, por = 'reembolso' WHERE id = ? AND devuelta IS NULL`, this.ahora(), x.id);
			const p = this.juegos.find((j) => j.id === x.juego)?.tienda?.pases?.find((q) => q.id === x.cosa);
			if (p) await this.quitarPase(cuenta, x.juego, p);
		}
	}

	// ── Gastar monedas ──
	/** `visto` es el precio que había en pantalla: si cambió, se avisa antes de gastar. */
	async canjear(cuenta: string, id: unknown, cosa: unknown, visto: unknown) {
		const { juego, m } = this.de(id);
		const pase = m.pases?.find((x) => x.id === cosa);
		const c = m.cosas.find((x) => x.id === cosa) ?? pase;
		if (!c) throw new Malo(404, 'Eso no se vende aquí.');
		const va = pase && this.mirarPase(pase, '', [], []);
		if (pase && !(va && va.hoy > 0 && va.hoy <= pase.dias.length)) throw new Malo(409, 'Ese pase no está abierto.');
		if (visto !== c.precio) throw new Malo(409, `El precio cambió: ahora cuesta ${c.precio}.`);
		// Mirar el saldo y gastar es una sola orden: no hay hueco entre las dos.
		const bien = await this.correr(`INSERT INTO cosas (cuenta, juego, cosa, precio, creada) SELECT ?1, ?2, ?3, ?4, ?5 WHERE ${SALDO} >= ?4 AND NOT EXISTS (SELECT 1 FROM cosas WHERE cuenta = ?1 AND juego = ?2 AND cosa = ?3 AND devuelta IS NULL)`, cuenta, juego, c.id, c.precio, this.ahora());
		if (bien) return;
		const s = await this.saldo(cuenta);
		throw s < c.precio && !(await this.tiene(cuenta, juego, c.id)) ? new Malo(402, `Te faltan ${c.precio - s} ${this.moneda.nombre[1]}.`) : new Malo(409, pase ? 'Ya tienes el pase.' : 'Esa ya es tuya.');
	}
	private async tiene(cuenta: string, juego: string, cosa: string) {
		return !!(await this.lista('SELECT 1 FROM cosas WHERE cuenta = ? AND juego = ? AND cosa = ? AND devuelta IS NULL', cuenta, juego, cosa)).length;
	}
	/** Regresa las monedas, no el dinero: eso lo hace una persona desde quien cobra. */
	async devolver(cuenta: string, id: unknown, cosa: unknown) {
		const { juego, m } = this.de(id);
		const t = this.ahora(), una = String(cosa ?? '');
		if (una && !m.cosas.some((x) => x.id === una) && !m.pases?.some((x) => x.id === una)) throw new Malo(404, 'Eso no se devuelve.');
		const bien = await this.correr(
			`UPDATE cosas SET devuelta = ?4, por = 'persona' WHERE cuenta = ?1 AND juego = ?2 AND cosa = ?3 AND devuelta IS NULL AND precio > 0 AND creada > ?5 AND NOT EXISTS (SELECT 1 FROM cosas WHERE cuenta = ?1 AND juego = ?2 AND por = ?3 AND devuelta IS NULL) AND NOT EXISTS (SELECT 1 FROM abonos WHERE cuenta = ?1 AND juego = ?2 AND quitadas = 0 AND ref GLOB ?3 || ':p*') AND (SELECT COUNT(*) FROM cosas WHERE cuenta = ?1 AND juego = ?2 AND por = 'persona' AND devuelta > ?6) < ?7`,
			cuenta, juego, una, t, t - DEVOLVER.dias * DIA, t - DEVOLVER.cada * DIA, DEVOLVER.veces
		);
		if (bien) return;
		const [c] = await this.lista<{ creada: number }>('SELECT creada FROM cosas WHERE cuenta = ? AND juego = ? AND cosa = ? AND devuelta IS NULL', cuenta, juego, una);
		if (!c) throw new Malo(404, 'Eso no lo tienes.');
		if (this.pasesUsados(await this.loMio(cuenta, juego), cuenta, m.pases ?? []).includes(una)) throw new Malo(403, 'Ya recogiste premios de ese pase, así que se queda contigo.');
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
		await this.db.batch([await this.q("UPDATE pases_directos SET cuenta = '' WHERE cuenta = ?", cuenta), await this.q('DELETE FROM cosas WHERE cuenta = ?', cuenta), await this.q(`DELETE FROM abonos WHERE cuenta = ? AND ${DE_PASE}`, cuenta), await this.q(`UPDATE abonos SET cuenta = '' WHERE cuenta = ?`, cuenta)]);
	}
}
