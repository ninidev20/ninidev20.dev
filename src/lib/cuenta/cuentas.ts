// La cuenta NiniDev20: una sola para todos los juegos. Se entra con Google, con GitHub o con un PIN
// que llega al correo; si el correo es el mismo, es la misma cuenta. De cada quien se sabe el correo,
// el apodo que puso, sus compras, sus partidas guardadas, sus likes y favoritos
// (gustos/) y su lista de amigos (amigos/). Nada más.
import { beneficioDe, catalogo, juegoDe, ORGANIZACION, REVISAR_POLAR } from './catalogo.ts';
import type { Persona } from './puertas.ts';

export interface Resultado<T> {
	results: T[];
	meta: { changes?: number };
}
export interface Orden {
	bind(...v: unknown[]): Orden;
	first<T>(): Promise<T | null>;
	all<T>(): Promise<Resultado<T>>;
	run(): Promise<Resultado<unknown>>;
}
/** Lo que se usa de D1; las pruebas ponen SQLite en su lugar. */
export interface Base {
	prepare(sql: string): Orden;
	batch(o: Orden[]): Promise<unknown>;
}
/** Un error que se le puede leer a la persona. */
export class Malo extends Error {
	constructor(
		public estado: number,
		texto: string
	) {
		super(texto);
	}
}
export interface Ficha {
	nombre: string;
	correo: string;
	/** Juegos comprados. */
	juegos: string[];
	/** Logros ganados en cada juego, según su partida guardada. */
	logros: Record<string, string[]>;
	/** Sus ninarios, y lo que compró con ellos en cada juego (caja.ts). */
	bolsa?: { saldo: number; cosas: Record<string, string[]> };
}
const MIN = 60_000;
const DIA = 24 * 60 * MIN;
export const SESION = 180 * DIA;
/** Veces al año que una compra puede pasar a otra cuenta: alcanza si pierdes el teléfono, no para repartirla. */
export const MUDANZAS = 3;
export const PESO_PARTIDA = 400_000;
const POLAR = 'https://api.polar.sh/v1/customer-portal/license-keys';
/** El PIN vence pronto y aguanta pocos intentos: son solo seis números. */
export const PIN = { dura: 10 * MIN, intentos: 5, espera: MIN, porHora: 5, porDia: 90 };

const TABLAS = [
	`CREATE TABLE IF NOT EXISTS cuentas (id TEXT PRIMARY KEY, nombre TEXT NOT NULL, correo TEXT NOT NULL UNIQUE, creada INTEGER NOT NULL)`,
	`CREATE TABLE IF NOT EXISTS puertas (puerta TEXT NOT NULL, sujeto TEXT NOT NULL, cuenta TEXT NOT NULL, PRIMARY KEY (puerta, sujeto))`,
	`CREATE INDEX IF NOT EXISTS puertas_cuenta ON puertas(cuenta)`,
	`CREATE TABLE IF NOT EXISTS sesiones (huella TEXT PRIMARY KEY, cuenta TEXT NOT NULL, vence INTEGER NOT NULL)`,
	`CREATE INDEX IF NOT EXISTS sesiones_cuenta ON sesiones(cuenta)`,
	`CREATE TABLE IF NOT EXISTS pines (correo TEXT PRIMARY KEY, huella TEXT NOT NULL, intentos INTEGER NOT NULL, vence INTEGER NOT NULL)`,
	`CREATE TABLE IF NOT EXISTS envios (correo TEXT NOT NULL, cuando INTEGER NOT NULL)`,
	`CREATE INDEX IF NOT EXISTS envios_cuando ON envios(cuando)`,
	`CREATE TABLE IF NOT EXISTS compras (clave TEXT PRIMARY KEY, juego TEXT NOT NULL, cuenta TEXT NOT NULL, creada INTEGER NOT NULL, revisada INTEGER NOT NULL)`,
	`CREATE INDEX IF NOT EXISTS compras_cuenta ON compras(cuenta)`,
	// Lo que Polar dejó de reconocer. Se guarda para poder devolverlo si fue un error suyo.
	`CREATE TABLE IF NOT EXISTS retiradas (clave TEXT PRIMARY KEY, juego TEXT NOT NULL, cuenta TEXT NOT NULL, cuando INTEGER NOT NULL)`,
	`CREATE TABLE IF NOT EXISTS mudanzas (clave TEXT NOT NULL, cuando INTEGER NOT NULL)`,
	`CREATE TABLE IF NOT EXISTS partidas (cuenta TEXT NOT NULL, juego TEXT NOT NULL, datos TEXT NOT NULL, version INTEGER NOT NULL, PRIMARY KEY (cuenta, juego))`
];

const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const azar = (n: number) => b64(crypto.getRandomValues(new Uint8Array(n)));
export const huella = async (s: string) => b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))));
export const apodo = (x: unknown) =>
	(typeof x === 'string' ? x : '').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 24) || 'Jugador';

export function correoDe(x: unknown) {
	const c = typeof x === 'string' ? x.trim().toLowerCase() : '';
	if (c.length > 254 || !/^[^\s@<>"',;:\\()[\]]+@[^\s@.]+(\.[^\s@.]+)+$/.test(c)) throw new Malo(400, 'Revisa el correo: algo no cuadra.');
	return c;
}

/** Solo cuentan los logros que el juego tiene de verdad, una vez cada uno. */
function ganados(id: string, texto: string | null) {
	const tiene = juegoDe(id)?.logros ?? [];
	try {
		const l = JSON.parse(texto ?? '[]') as unknown;
		return Array.isArray(l) ? tiene.filter((x) => l.includes(x.id)).map((x) => x.id) : [];
	} catch {
		return [];
	}
}

export class Cuentas {
	private listas?: Promise<unknown>;
	constructor(
		private db: Base,
		private ahora: () => number = Date.now,
		private pedir: typeof fetch = (...a) => fetch(...a),
		private organizacion = ORGANIZACION,
		private juegos = catalogo,
		private revisa = REVISAR_POLAR
	) {}

	private async q(sql: string, ...v: unknown[]) {
		// La primera vez se arman las tablas; después, esta espera ya está resuelta.
		await (this.listas ??= this.db.batch(TABLAS.map((t) => this.db.prepare(t))).catch((e) => {
			this.listas = undefined;
			throw e;
		}));
		return this.db.prepare(sql).bind(...v);
	}
	private async correr(sql: string, ...v: unknown[]) {
		return (await (await this.q(sql, ...v)).run()).meta.changes ?? 0;
	}
	private async uno<T>(sql: string, ...v: unknown[]) {
		return (await this.q(sql, ...v)).first<T>();
	}
	private async lista<T>(sql: string, ...v: unknown[]) {
		return (await (await this.q(sql, ...v)).all<T>()).results;
	}

	// ── Entrar ──
	/** Una persona ya comprobada por Google, GitHub o su PIN. Si es nueva, se le abre la cuenta. */
	async pasar(p: Persona) {
		const ya = await this.uno<{ cuenta: string }>('SELECT cuenta FROM puertas WHERE puerta = ? AND sujeto = ?', p.puerta, p.sujeto);
		if (ya) return ya.cuenta;
		await this.correr('INSERT OR IGNORE INTO cuentas (id, nombre, correo, creada) VALUES (?, ?, ?, ?)', azar(16), apodo(p.nombre), p.correo, this.ahora());
		const c = await this.uno<{ id: string }>('SELECT id FROM cuentas WHERE correo = ?', p.correo);
		await this.correr('INSERT OR IGNORE INTO puertas (puerta, sujeto, cuenta) VALUES (?, ?, ?)', p.puerta, p.sujeto, c!.id);
		return c!.id;
	}
	/** Prepara un PIN para ese correo y dice cuál es, para mandarlo. */
	async darPin(x: unknown) {
		const correo = correoDe(x), t = this.ahora();
		await this.correr('DELETE FROM envios WHERE cuando < ?', t - DIA);
		await this.correr('DELETE FROM pines WHERE vence < ?', t);
		const e = await this.uno<{ hoy: number; hora: number; ultimo: number | null }>('SELECT COUNT(*) AS hoy, SUM(correo = ?1 AND cuando > ?2) AS hora, MAX(CASE WHEN correo = ?1 THEN cuando END) AS ultimo FROM envios', correo, t - 60 * MIN);
		if ((e?.ultimo ?? 0) > t - PIN.espera) throw new Malo(429, 'Ya te mandamos uno. Espera un minuto antes de pedir otro.');
		if ((e?.hora ?? 0) >= PIN.porHora) throw new Malo(429, 'Pediste muchos PIN. Prueba en una hora, o entra con Google.');
		if ((e?.hoy ?? 0) >= PIN.porDia) throw new Malo(503, 'Hoy ya no podemos mandar más correos. Entra con Google o prueba mañana.');
		const pin = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');
		await this.db.batch([
			await this.q('INSERT INTO envios (correo, cuando) VALUES (?, ?)', correo, t),
			await this.q('INSERT OR REPLACE INTO pines (correo, huella, intentos, vence) VALUES (?, ?, 0, ?)', correo, await huella(`${correo} ${pin}`), t + PIN.dura)
		]);
		return { correo, pin };
	}
	async usarPin(x: unknown, y: unknown) {
		const correo = correoDe(x), pin = String(y ?? '').replace(/\D/g, '');
		// El intento se cuenta antes de mirar: probar muchos a la vez no da más oportunidades.
		const p = await this.uno<{ huella: string }>('UPDATE pines SET intentos = intentos + 1 WHERE correo = ? AND vence > ? AND intentos < ? RETURNING huella', correo, this.ahora(), PIN.intentos);
		if (!p) throw new Malo(400, 'Ese PIN ya venció. Pide otro.');
		if (p.huella !== (await huella(`${correo} ${pin}`))) throw new Malo(400, 'Ese no es el PIN. Revisa el correo más reciente.');
		await this.correr('DELETE FROM pines WHERE correo = ?', correo);
		return this.pasar({ puerta: 'correo', sujeto: correo, correo, nombre: correo.split('@')[0] });
	}
	async renombrar(cuenta: string, nombre: unknown) {
		await this.correr('UPDATE cuentas SET nombre = ? WHERE id = ?', apodo(nombre), cuenta);
	}

	// ── Sesiones ──
	async abrir(cuenta: string) {
		const ficha = azar(32);
		await this.correr('INSERT INTO sesiones (huella, cuenta, vence) VALUES (?, ?, ?)', await huella(ficha), cuenta, this.ahora() + SESION);
		return ficha;
	}
	/** La sesión de una galleta: de qué cuenta es y su huella, que por sí sola no abre nada. */
	sesion = async (ficha: string) => this.uno<{ cuenta: string; huella: string }>('SELECT cuenta, huella FROM sesiones WHERE huella = ? AND vence > ?', await huella(ficha), this.ahora());
	async deQuien(ficha: string | undefined) {
		return (ficha && (await this.sesion(ficha))?.cuenta) || null;
	}
	async cerrar(ficha: string | undefined) {
		if (ficha) await this.correr('DELETE FROM sesiones WHERE huella = ?', await huella(ficha));
	}
	async ficha(cuenta: string): Promise<Ficha> {
		const [c, juegos, partidas] = await Promise.all([
			this.uno<{ nombre: string; correo: string }>('SELECT nombre, correo FROM cuentas WHERE id = ?', cuenta),
			this.lista<{ juego: string }>('SELECT DISTINCT juego FROM compras WHERE cuenta = ?', cuenta),
			this.lista<{ juego: string; logros: string | null }>("SELECT juego, json_extract(datos, '$.logros') AS logros FROM partidas WHERE cuenta = ?", cuenta)
		]);
		if (!c) throw new Malo(401, 'Vuelve a entrar a tu cuenta.');
		return { nombre: c.nombre, correo: c.correo, juegos: juegos.map((j) => j.juego), logros: Object.fromEntries(partidas.map((p) => [p.juego, ganados(p.juego, p.logros)])) };
	}
	async borrar(cuenta: string) {
		await this.db.batch(await Promise.all(['puertas', 'sesiones', 'compras', 'retiradas', 'partidas'].map((t) => this.q(`DELETE FROM ${t} WHERE cuenta = ?`, cuenta))));
		await this.correr('DELETE FROM cuentas WHERE id = ?', cuenta);
	}

	// ── Compras hechas con Polar. Las demás, en ventas.ts ──
	private venta(id: unknown) {
		const j = juegoDe(id) && this.juegos.find((x) => x.id === id), beneficio = beneficioDe(j || undefined);
		if (!j || !beneficio || !this.organizacion) throw new Malo(404, 'Ese juego no está a la venta.');
		return { juego: j.id, beneficio };
	}
	/** Al volver de pagar, Polar deja una ficha de comprador: con ella se busca la clave recién comprada. */
	async reclamarPago(cuenta: string, id: unknown, ficha: unknown) {
		const { juego, beneficio } = this.venta(id);
		if (typeof ficha !== 'string' || !/^[\w-]{8,300}$/.test(ficha)) throw new Malo(400, 'Falta la ficha de la compra.');
		const r = await this.pedir(`${POLAR}/?benefit_id=${encodeURIComponent(beneficio)}&limit=100`, { headers: { authorization: `Bearer ${ficha}` } });
		if (!r.ok) throw new Malo(502, 'Todavía no vemos tu compra. Prueba en un momento.');
		const { items = [] } = (await r.json()) as { items?: { key: string; status: string; benefit_id: string; organization_id: string }[] };
		const claves = items.filter((k) => k.status === 'granted' && k.benefit_id === beneficio && k.organization_id === this.organizacion);
		for (const k of claves) {
			const de = await this.uno<{ cuenta: string }>('SELECT cuenta FROM compras WHERE clave = ?', k.key);
			if (de?.cuenta === cuenta) return juego;
			if (de) continue;
			await this.anotar(k.key, juego, cuenta);
			return juego;
		}
		throw new Malo(404, claves.length ? 'Esa compra ya está en otra cuenta.' : 'Todavía no vemos tu compra. Prueba en un momento.');
	}
	/** La clave de la compra es el respaldo: trae la compra a esta cuenta y se la quita a la que la tenía. */
	async reclamarClave(cuenta: string, id: unknown, x: unknown) {
		const { juego, beneficio } = this.venta(id);
		const clave = typeof x === 'string' ? x.trim() : '';
		if (!clave || clave.length > 100) throw new Malo(400, 'Copia la clave completa, tal como sale en tu compra.');
		if (!(await this.vale(clave, beneficio))) throw new Malo(404, 'Esa clave no es válida. Cópiala completa, tal como sale en tu compra.');
		const de = await this.uno<{ cuenta: string }>('SELECT cuenta FROM compras WHERE clave = ?', clave);
		if (de?.cuenta === cuenta) return juego;
		if (de) {
			const n = await this.uno<{ n: number }>('SELECT COUNT(*) AS n FROM mudanzas WHERE clave = ? AND cuando > ?', clave, this.ahora() - 365 * DIA);
			if ((n?.n ?? 0) >= MUDANZAS) throw new Malo(403, 'Esa clave ya cambió de cuenta muchas veces este año. Escríbenos si es tuya.');
			await this.db.batch([await this.q('INSERT INTO mudanzas (clave, cuando) VALUES (?, ?)', clave, this.ahora()), await this.q('UPDATE compras SET cuenta = ?, revisada = ? WHERE clave = ?', cuenta, this.ahora(), clave)]);
		} else await this.anotar(clave, juego, cuenta);
		return juego;
	}
	private async anotar(clave: string, juego: string, cuenta: string) {
		const t = this.ahora();
		if (!(await this.correr('INSERT OR IGNORE INTO compras (clave, juego, cuenta, creada, revisada) VALUES (?, ?, ?, ?, ?)', clave, juego, cuenta, t, t))) throw new Malo(409, 'Esa compra ya está en otra cuenta.');
	}
	private async vale(clave: string, beneficio: string) {
		const r = await this.pedir(`${POLAR}/validate`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: clave, organization_id: this.organizacion, benefit_id: beneficio }) });
		if (r.status === 404) return false;
		if (!r.ok) throw new Malo(502, 'No se pudo revisar la compra. Prueba en un momento.');
		return ((await r.json()) as { status?: string }).status === 'granted';
	}
	/** Una vez al día se confirma que la compra sigue en pie (un reembolso la apaga). Si Polar no responde, se queda. */
	async revisar(cuenta: string) {
		if (!this.revisa || !this.organizacion) return;
		for (const c of await this.lista<{ clave: string; juego: string }>('SELECT clave, juego FROM compras WHERE cuenta = ? AND revisada < ?', cuenta, this.ahora() - DIA)) {
			const beneficio = beneficioDe(this.juegos.find((j) => j.id === c.juego));
			if (!beneficio) continue;
			const vale = await this.vale(c.clave, beneficio).catch(() => null);
			if (vale === false) await this.db.batch([await this.q('INSERT OR REPLACE INTO retiradas (clave, juego, cuenta, cuando) VALUES (?, ?, ?, ?)', c.clave, c.juego, cuenta, this.ahora()), await this.q('DELETE FROM compras WHERE clave = ?', c.clave)]);
			else if (vale) await this.correr('UPDATE compras SET revisada = ? WHERE clave = ?', this.ahora(), c.clave);
		}
	}

	// ── Partidas guardadas ──
	async leerPartida(cuenta: string, id: unknown) {
		const j = juegoDe(id);
		if (!j) throw new Malo(404, 'No conocemos ese juego.');
		const p = await this.uno<{ datos: string; version: number }>('SELECT datos, version FROM partidas WHERE cuenta = ? AND juego = ?', cuenta, j.id);
		return p ? { datos: JSON.parse(p.datos) as unknown, version: p.version } : { datos: null, version: 0 };
	}
	/** Guarda solo si nadie guardó después de lo que este aparato leyó; si no, devuelve `null` y toca juntar. */
	async guardarPartida(cuenta: string, id: unknown, datos: unknown, version: unknown) {
		const j = juegoDe(id);
		if (!j) throw new Malo(404, 'No conocemos ese juego.');
		if (!datos || typeof datos !== 'object' || !Number.isSafeInteger(version)) throw new Malo(400, 'Esa partida no se entiende.');
		const texto = JSON.stringify(datos);
		if (texto.length > PESO_PARTIDA) throw new Malo(413, 'Esa partida pesa demasiado.');
		const v = version as number;
		const n = v
			? await this.correr('UPDATE partidas SET datos = ?, version = version + 1 WHERE cuenta = ? AND juego = ? AND version = ?', texto, cuenta, j.id, v)
			: await this.correr('INSERT OR IGNORE INTO partidas (cuenta, juego, datos, version) VALUES (?, ?, ?, 1)', cuenta, j.id, texto);
		return n ? v + 1 : null;
	}
}
