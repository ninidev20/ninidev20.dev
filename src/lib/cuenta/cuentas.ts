// La cuenta NiniDev20: una sola para todos los juegos. Se entra con la llave del aparato (huella,
// cara o PIN), sin correo ni contraseña que guardar. De cada quien se sabe el apodo que puso, sus
// compras y sus partidas guardadas. Nada más.
import {
	generateAuthenticationOptions,
	generateRegistrationOptions,
	verifyAuthenticationResponse,
	verifyRegistrationResponse,
	type AuthenticationResponseJSON,
	type AuthenticatorTransport,
	type RegistrationResponseJSON
} from '@simplewebauthn/server';
import { catalogo, juegoDe, ORGANIZACION, seVende } from './catalogo.ts';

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
export interface Sitio {
	origen: string;
	rp: string;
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
	/** Juegos comprados. */
	juegos: string[];
	/** Logros ganados en cada juego, según su partida guardada. */
	logros: Record<string, string[]>;
	llaves: { id: string; creada: number }[];
}
type Que = 'crear' | 'entrar' | 'llave' | 'codigo';

const MIN = 60_000;
const DIA = 24 * 60 * MIN;
export const SESION = 180 * DIA;
/** Veces al año que una compra puede pasar a otra cuenta: alcanza si pierdes el teléfono, no para repartirla. */
export const MUDANZAS = 3;
export const PESO_PARTIDA = 400_000;
const POLAR = 'https://api.polar.sh/v1/customer-portal/license-keys';
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const TABLAS = [
	`CREATE TABLE IF NOT EXISTS cuentas (id TEXT PRIMARY KEY, nombre TEXT NOT NULL, creada INTEGER NOT NULL)`,
	`CREATE TABLE IF NOT EXISTS llaves (id TEXT PRIMARY KEY, cuenta TEXT NOT NULL, publica TEXT NOT NULL, usos INTEGER NOT NULL, por TEXT NOT NULL, creada INTEGER NOT NULL)`,
	`CREATE INDEX IF NOT EXISTS llaves_cuenta ON llaves(cuenta)`,
	`CREATE TABLE IF NOT EXISTS sesiones (huella TEXT PRIMARY KEY, cuenta TEXT NOT NULL, vence INTEGER NOT NULL)`,
	`CREATE INDEX IF NOT EXISTS sesiones_cuenta ON sesiones(cuenta)`,
	`CREATE TABLE IF NOT EXISTS retos (reto TEXT PRIMARY KEY, que TEXT NOT NULL, cuenta TEXT NOT NULL, nombre TEXT NOT NULL, vence INTEGER NOT NULL)`,
	`CREATE TABLE IF NOT EXISTS compras (clave TEXT PRIMARY KEY, juego TEXT NOT NULL, cuenta TEXT NOT NULL, creada INTEGER NOT NULL, revisada INTEGER NOT NULL)`,
	`CREATE INDEX IF NOT EXISTS compras_cuenta ON compras(cuenta)`,
	`CREATE TABLE IF NOT EXISTS mudanzas (clave TEXT NOT NULL, cuando INTEGER NOT NULL)`,
	`CREATE TABLE IF NOT EXISTS partidas (cuenta TEXT NOT NULL, juego TEXT NOT NULL, datos TEXT NOT NULL, version INTEGER NOT NULL, PRIMARY KEY (cuenta, juego))`
];

const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const azar = (n: number) => b64(crypto.getRandomValues(new Uint8Array(n)));
const huella = async (s: string) => b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))));
export const apodo = (x: unknown) =>
	(typeof x === 'string' ? x : '').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 24) || 'Jugador';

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
		private juegos = catalogo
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

	// ── Retos: cada uno sirve una sola vez, para lo que se pidió ──
	private async esperar(que: Que, reto: string, cuenta = '', nombre = '', dura = 5 * MIN) {
		const t = this.ahora();
		await this.correr('DELETE FROM retos WHERE vence < ?', t);
		const n = await this.uno<{ n: number }>('SELECT COUNT(*) AS n FROM retos');
		if ((n?.n ?? 0) > 3000) throw new Malo(503, 'Hay mucha gente entrando. Prueba en un minuto.');
		await this.correr('INSERT INTO retos (reto, que, cuenta, nombre, vence) VALUES (?, ?, ?, ?, ?)', reto, que, cuenta, nombre, t + dura);
	}
	private async gastar(que: Que, reto: string) {
		const r = await this.uno<{ cuenta: string; nombre: string }>('DELETE FROM retos WHERE reto = ? AND que = ? AND vence >= ? RETURNING cuenta, nombre', reto, que, this.ahora());
		if (!r) throw new Malo(400, que === 'codigo' ? 'Ese código no sirve o ya venció.' : 'Se tardó mucho. Prueba otra vez.');
		return r;
	}
	private retoDe(r: { response?: { clientDataJSON?: unknown } } | null) {
		try {
			const c = JSON.parse(new TextDecoder().decode(deB64(String(r?.response?.clientDataJSON)))) as { challenge?: unknown };
			if (typeof c.challenge === 'string') return c.challenge;
		} catch {
			// Cae abajo.
		}
		throw new Malo(400, 'Esa llave no sirvió.');
	}

	// ── Crear y entrar ──
	async pedirCrear(nombre: unknown, sitio: Sitio) {
		const id = azar(16);
		return this.opcionesLlave('crear', id, apodo(nombre), sitio, []);
	}
	async pedirLlave(cuenta: string, sitio: Sitio) {
		const f = await this.uno<{ nombre: string }>('SELECT nombre FROM cuentas WHERE id = ?', cuenta);
		const tiene = await this.lista<{ id: string }>('SELECT id FROM llaves WHERE cuenta = ?', cuenta);
		if (tiene.length >= 10) throw new Malo(400, 'Ya tienes diez llaves.');
		return this.opcionesLlave('llave', cuenta, f?.nombre ?? 'Jugador', sitio, tiene.map((l) => l.id));
	}
	private async opcionesLlave(que: 'crear' | 'llave', cuenta: string, nombre: string, sitio: Sitio, tiene: string[]) {
		const o = await generateRegistrationOptions({
			rpName: 'NiniDev20',
			rpID: sitio.rp,
			userName: nombre,
			userDisplayName: nombre,
			userID: new TextEncoder().encode(cuenta) as Uint8Array<ArrayBuffer>,
			attestationType: 'none',
			excludeCredentials: tiene.map((id) => ({ id })),
			authenticatorSelection: { residentKey: 'required', userVerification: 'preferred' }
		});
		await this.esperar(que, o.challenge, cuenta, nombre);
		return o;
	}
	/** Termina de crear la cuenta (`crear`) o suma una llave a la tuya (`llave`). */
	async guardarLlave(que: 'crear' | 'llave', r: RegistrationResponseJSON, sitio: Sitio, mia = '') {
		const reto = this.retoDe(r);
		const e = await this.gastar(que, reto);
		if (que === 'llave' && e.cuenta !== mia) throw new Malo(403, 'Vuelve a entrar a tu cuenta.');
		const v = await verifyRegistrationResponse({ response: r, expectedChallenge: reto, expectedOrigin: sitio.origen, expectedRPID: sitio.rp, requireUserVerification: false }).catch(() => null);
		if (!v?.verified) throw new Malo(400, 'Esa llave no sirvió.');
		const c = v.registrationInfo.credential;
		if (await this.uno('SELECT id FROM llaves WHERE id = ?', c.id)) throw new Malo(409, 'Ese aparato ya tiene una llave. Entra con ella.');
		const t = this.ahora();
		const ordenes = [await this.q('INSERT INTO llaves (id, cuenta, publica, usos, por, creada) VALUES (?, ?, ?, ?, ?, ?)', c.id, e.cuenta, b64(c.publicKey), c.counter, JSON.stringify(c.transports ?? []), t)];
		if (que === 'crear') ordenes.unshift(await this.q('INSERT INTO cuentas (id, nombre, creada) VALUES (?, ?, ?)', e.cuenta, e.nombre, t));
		await this.db.batch(ordenes);
		return e.cuenta;
	}
	async pedirEntrar(sitio: Sitio) {
		const o = await generateAuthenticationOptions({ rpID: sitio.rp, userVerification: 'preferred' });
		await this.esperar('entrar', o.challenge);
		return o;
	}
	async entrar(r: AuthenticationResponseJSON, sitio: Sitio) {
		const reto = this.retoDe(r);
		await this.gastar('entrar', reto);
		const l = await this.uno<{ id: string; cuenta: string; publica: string; usos: number; por: string }>('SELECT * FROM llaves WHERE id = ?', String(r.id));
		if (!l) throw new Malo(404, 'Esa llave no tiene cuenta aquí. Puedes crear una.');
		const v = await verifyAuthenticationResponse({
			response: r,
			expectedChallenge: reto,
			expectedOrigin: sitio.origen,
			expectedRPID: sitio.rp,
			requireUserVerification: false,
			credential: { id: l.id, publicKey: deB64(l.publica) as Uint8Array<ArrayBuffer>, counter: l.usos, transports: JSON.parse(l.por) as AuthenticatorTransport[] }
		}).catch(() => null);
		if (!v?.verified) throw new Malo(400, 'Esa llave no sirvió.');
		await this.correr('UPDATE llaves SET usos = ? WHERE id = ?', v.authenticationInfo.newCounter, l.id);
		return l.cuenta;
	}
	/** Un código corto para abrir la cuenta en otro aparato, por si la llave no llega sola hasta allá. */
	async darCodigo(cuenta: string) {
		await this.correr("DELETE FROM retos WHERE que = 'codigo' AND cuenta = ?", cuenta);
		const c = [...crypto.getRandomValues(new Uint8Array(8))].map((b) => LETRAS[b & 31]).join('');
		await this.esperar('codigo', await huella(c), cuenta, '', 10 * MIN);
		return `${c.slice(0, 4)}-${c.slice(4)}`;
	}
	async usarCodigo(x: unknown) {
		const c = String(x ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
		return (await this.gastar('codigo', await huella(c))).cuenta;
	}

	// ── Sesiones ──
	async abrir(cuenta: string) {
		const ficha = azar(32);
		await this.correr('INSERT INTO sesiones (huella, cuenta, vence) VALUES (?, ?, ?)', await huella(ficha), cuenta, this.ahora() + SESION);
		return ficha;
	}
	async deQuien(ficha: string | undefined) {
		if (!ficha) return null;
		return (await this.uno<{ cuenta: string }>('SELECT cuenta FROM sesiones WHERE huella = ? AND vence > ?', await huella(ficha), this.ahora()))?.cuenta ?? null;
	}
	async cerrar(ficha: string | undefined) {
		if (ficha) await this.correr('DELETE FROM sesiones WHERE huella = ?', await huella(ficha));
	}
	async ficha(cuenta: string): Promise<Ficha> {
		const [c, juegos, llaves, partidas] = await Promise.all([
			this.uno<{ nombre: string }>('SELECT nombre FROM cuentas WHERE id = ?', cuenta),
			this.lista<{ juego: string }>('SELECT DISTINCT juego FROM compras WHERE cuenta = ?', cuenta),
			this.lista<{ id: string; creada: number }>('SELECT id, creada FROM llaves WHERE cuenta = ? ORDER BY creada', cuenta),
			this.lista<{ juego: string; logros: string | null }>("SELECT juego, json_extract(datos, '$.logros') AS logros FROM partidas WHERE cuenta = ?", cuenta)
		]);
		if (!c) throw new Malo(401, 'Vuelve a entrar a tu cuenta.');
		return { nombre: c.nombre, juegos: juegos.map((j) => j.juego), logros: Object.fromEntries(partidas.map((p) => [p.juego, ganados(p.juego, p.logros)])), llaves };
	}
	async borrar(cuenta: string) {
		await this.db.batch(await Promise.all(['llaves', 'sesiones', 'compras', 'partidas', 'retos'].map((t) => this.q(`DELETE FROM ${t} WHERE cuenta = ?`, cuenta))));
		await this.correr('DELETE FROM cuentas WHERE id = ?', cuenta);
	}

	// ── Compras ──
	private venta(id: unknown) {
		const j = juegoDe(id) && this.juegos.find((x) => x.id === id);
		if (!j || !seVende(j, this.organizacion)) throw new Malo(404, 'Ese juego no está a la venta.');
		return { juego: j.id, beneficio: j.venta!.beneficio };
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
	/** La clave del correo es el respaldo: trae la compra a esta cuenta y se la quita a la que la tenía. */
	async reclamarClave(cuenta: string, id: unknown, x: unknown) {
		const { juego, beneficio } = this.venta(id);
		const clave = typeof x === 'string' ? x.trim() : '';
		if (!clave || clave.length > 100) throw new Malo(400, 'Copia la clave tal como llegó en tu correo.');
		if (!(await this.vale(clave, beneficio))) throw new Malo(404, 'Esa clave no es válida. Cópiala tal como llegó en tu correo.');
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
		for (const c of await this.lista<{ clave: string; juego: string }>('SELECT clave, juego FROM compras WHERE cuenta = ? AND revisada < ?', cuenta, this.ahora() - DIA)) {
			const v = this.juegos.find((j) => j.id === c.juego)?.venta;
			if (!v?.beneficio || !this.organizacion) continue;
			const vale = await this.vale(c.clave, v.beneficio).catch(() => null);
			if (vale === false) await this.correr('DELETE FROM compras WHERE clave = ?', c.clave);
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
