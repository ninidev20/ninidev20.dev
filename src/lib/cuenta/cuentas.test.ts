import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import { catalogo, seVende } from './catalogo';
import { apodo, correoDe, Cuentas, MUDANZAS, PIN, SESION, type Base, type Orden } from './cuentas';
import { porGitHub, porGoogle } from './puertas';

/** D1 de mentira sobre SQLite de verdad. */
function base(): Base {
	const db = new DatabaseSync(':memory:');
	const orden = (sql: string, v: unknown[] = []): Orden => ({
		bind: (...x) => orden(sql, x),
		first: async <T>() => (db.prepare(sql).get(...(v as string[])) as T) ?? null,
		all: async <T>() => ({ results: db.prepare(sql).all(...(v as string[])) as T[], meta: {} }),
		run: async () => ({ results: [], meta: { changes: Number(db.prepare(sql).run(...(v as string[])).changes) } })
	});
	return { prepare: (s) => orden(s), batch: async (o) => { for (const x of o) await x.run(); } };
}
const ORG = 'org-1';
const juegos = catalogo.map((j) => (j.id === 'noctara' ? { ...j, venta: { precio: '4.99 USD', cobra: 'polar', cobro: { polar: { pago: 'https://buy.polar.sh/x', producto: 'ben-1' } }, abierta: false } } : j));

let t: number, db: Base, c: Cuentas, buenas: Set<string>, caida: boolean, pedidos: string[];
/** Polar de mentira: una ficha de comprador por clave, `ficha-<clave>`. */
const polar = (async (u: string, o?: RequestInit) => {
	pedidos.push(String(u));
	if (caida) return new Response('', { status: 500 });
	if (String(u).endsWith('/validate')) {
		const b = JSON.parse(String(o?.body)) as Record<string, string>;
		return buenas.has(b.key) && b.organization_id === ORG && b.benefit_id === 'ben-1' ? Response.json({ status: 'granted' }) : new Response('', { status: 404 });
	}
	const k = (o?.headers as Record<string, string>).authorization.replace('Bearer ficha-', '');
	return Response.json({ items: buenas.has(k) ? [{ key: k, status: 'granted', benefit_id: 'ben-1', organization_id: ORG }] : [] });
}) as typeof fetch;
const crear = async (nombre = 'Ana') => ({ id: await c.pasar({ puerta: 'google', sujeto: `g-${nombre}`, correo: `${nombre.toLowerCase()}@ejemplo.com`, nombre }) });

beforeEach(() => {
	t = 1e12; buenas = new Set(['CLAVE-A']); caida = false; pedidos = [];
	db = base();
	c = new Cuentas(db, () => t, polar, ORG, juegos);
});

describe('entrar', () => {
	it('el mismo correo es la misma cuenta, entre por donde entre', async () => {
		const { id } = await crear();
		expect((await crear()).id).toBe(id);
		expect(await c.pasar({ puerta: 'github', sujeto: '7', correo: 'ana@ejemplo.com', nombre: 'anita' })).toBe(id);
		const { pin } = await c.darPin(' Ana@Ejemplo.com ');
		expect(await c.usarPin('ana@ejemplo.com', pin)).toBe(id);
		expect((await crear('Beto')).id).not.toBe(id);
		// Si cambia su correo en Google, sigue siendo la misma persona.
		expect(await c.pasar({ puerta: 'google', sujeto: 'g-Ana', correo: 'otra@ejemplo.com', nombre: 'Ana' })).toBe(id);
	});
	it('el PIN sirve una vez, vence y aguanta pocos intentos', async () => {
		const malo = (p: string) => (p === '000000' ? '111111' : '000000');
		const a = await c.darPin('a@b.co');
		await expect(c.usarPin('a@b.co', malo(a.pin))).rejects.toThrow('no es el PIN');
		await expect(c.usarPin('otro@b.co', a.pin)).rejects.toThrow('venció');
		await c.usarPin('a@b.co', `${a.pin.slice(0, 3)} ${a.pin.slice(3)}`);
		await expect(c.usarPin('a@b.co', a.pin)).rejects.toThrow('venció');
		t += PIN.espera + 1;
		const b = await c.darPin('a@b.co');
		for (let i = 0; i < PIN.intentos; i++) await expect(c.usarPin('a@b.co', malo(b.pin))).rejects.toThrow('no es el PIN');
		await expect(c.usarPin('a@b.co', b.pin)).rejects.toThrow('venció');
		t += PIN.espera + 1;
		const d = await c.darPin('a@b.co');
		t += PIN.dura + 1;
		await expect(c.usarPin('a@b.co', d.pin)).rejects.toThrow('venció');
	});
	it('no se puede llenar de correos a nadie ni gastar el día entero', async () => {
		await c.darPin('a@b.co');
		await expect(c.darPin('a@b.co')).rejects.toThrow('Espera un minuto');
		for (let i = 1; i < PIN.porHora; i++) { t += PIN.espera + 1; await c.darPin('a@b.co'); }
		t += PIN.espera + 1;
		await expect(c.darPin('a@b.co')).rejects.toThrow('en una hora');
		for (let i = PIN.porHora; i < PIN.porDia; i++) await c.darPin(`p${i}@b.co`);
		await expect(c.darPin('nuevo@b.co')).rejects.toThrow('Hoy ya no');
	});
	it('no acepta correos torcidos', () => {
		for (const x of ['', 'a', 'a@b', 'a@b.co,c@d.co', 'a b@c.co', '<a@b.co>', 'a@b..co', null, {}]) expect(() => correoDe(x), String(x)).toThrow('Revisa');
		expect(correoDe(' Ana.D+x@Mi-Casa.com.pa ')).toBe('ana.d+x@mi-casa.com.pa');
	});
	it('la sesión vence y se cierra', async () => {
		const { id } = await crear();
		const a = await c.abrir(id), b = await c.abrir(id);
		await c.cerrar(a);
		expect(await c.deQuien(a)).toBeNull();
		expect(await c.deQuien(b)).toBe(id);
		t += SESION + 1;
		expect(await c.deQuien(b)).toBeNull();
		expect(await c.deQuien('cualquiera')).toBeNull();
	});
	it('el apodo siempre es algo legible', () => {
		expect(apodo('')).toBe('Jugador');
		expect(apodo({})).toBe('Jugador');
		expect(apodo('a'.repeat(99))).toHaveLength(24);
	});
});

describe('compras', () => {
	it('al volver de pagar, el juego queda en la cuenta sin copiar nada', async () => {
		const { id } = await crear();
		await c.reclamarPago(id, 'noctara', 'ficha-CLAVE-A');
		await c.reclamarPago(id, 'noctara', 'ficha-CLAVE-A');
		expect((await c.ficha(id)).juegos).toEqual(['noctara']);
	});
	it('una compra vive en una sola cuenta: repartir la clave se la quita a su dueño', async () => {
		const a = await crear(), b = await crear('Beto');
		await c.reclamarPago(a.id, 'noctara', 'ficha-CLAVE-A');
		await expect(c.reclamarPago(b.id, 'noctara', 'ficha-CLAVE-A')).rejects.toThrow('otra cuenta');
		await c.reclamarClave(b.id, 'noctara', ' CLAVE-A ');
		expect((await c.ficha(a.id)).juegos).toEqual([]);
		expect((await c.ficha(b.id)).juegos).toEqual(['noctara']);
	});
	it('la clave no se pasa de mano en mano todo el año', async () => {
		const a = await crear(), b = await crear('Beto');
		await c.reclamarClave(a.id, 'noctara', 'CLAVE-A');
		for (let i = 0; i < MUDANZAS; i++) await c.reclamarClave(i % 2 ? a.id : b.id, 'noctara', 'CLAVE-A');
		await expect(c.reclamarClave(MUDANZAS % 2 ? a.id : b.id, 'noctara', 'CLAVE-A')).rejects.toThrow('muchas veces');
	});
	it('no entra una clave inventada ni un juego que no se vende', async () => {
		const { id } = await crear();
		await expect(c.reclamarClave(id, 'noctara', 'NADA')).rejects.toThrow('no es válida');
		await expect(c.reclamarClave(id, 'myria', 'CLAVE-A')).rejects.toThrow('no está a la venta');
		await expect(c.reclamarPago(id, 'noctara', '../x')).rejects.toThrow('Falta la ficha');
		await expect(c.reclamarPago(id, 'noctara', 'ficha-NADA')).rejects.toThrow('Todavía no vemos');
	});
	it('un reembolso la apaga al día siguiente; si Polar se cae, no', async () => {
		const { id } = await crear();
		await c.reclamarClave(id, 'noctara', 'CLAVE-A');
		buenas.clear();
		const n = pedidos.length;
		await c.revisar(id);
		expect(pedidos).toHaveLength(n);
		t += 25 * 3600_000; caida = true;
		await c.revisar(id);
		expect((await c.ficha(id)).juegos).toEqual(['noctara']);
		caida = false;
		await c.revisar(id);
		expect((await c.ficha(id)).juegos).toEqual([]);
		// Queda anotada, por si fue un error de Polar.
		expect(await db.prepare('SELECT clave, juego, cuenta FROM retiradas').bind().first()).toEqual({ clave: 'CLAVE-A', juego: 'noctara', cuenta: id });
	});
	it('jubilado Polar, lo comprado se queda aunque allá ya no exista', async () => {
		const { id } = await crear();
		await c.reclamarClave(id, 'noctara', 'CLAVE-A');
		buenas.clear();
		t += 25 * 3600_000;
		const n = pedidos.length;
		await new Cuentas(db, () => t, polar, ORG, juegos, false).revisar(id);
		expect(pedidos).toHaveLength(n);
		expect((await c.ficha(id)).juegos).toEqual(['noctara']);
	});
	it('la clave de Polar sirve aunque hoy cobre otro', async () => {
		const { id } = await crear();
		const otros = juegos.map((j) => (j.venta ? { ...j, venta: { ...j.venta, cobra: 'tebex' } } : j));
		await new Cuentas(db, () => t, polar, ORG, otros).reclamarClave(id, 'noctara', 'CLAVE-A');
		expect((await c.ficha(id)).juegos).toEqual(['noctara']);
	});
	it('todas las ventas están en pausa: Noctara con Polar, y los otros tres con Tebex y sin número todavía', () => {
		expect(catalogo.filter((j) => seVende(j)).map((j) => j.id)).toEqual(['noctara']);
		expect(catalogo.filter((j) => j.venta?.abierta && !seVende(j)).map((j) => j.id)).toEqual(['heliara', 'zadkira', 'villamona']);
		expect(catalogo.flatMap((j) => j.venta?.cobra ?? [])).toEqual(['polar', 'tebex', 'tebex', 'tebex']);
		expect(catalogo.flatMap((j) => j.venta?.pronto ?? [])).toEqual([true, true, true, true]);
	});
});

describe('partidas y logros', () => {
	it('un aparato atrasado no pisa la partida nueva', async () => {
		const { id } = await crear();
		expect(await c.leerPartida(id, 'noctara')).toEqual({ datos: null, version: 0 });
		expect(await c.guardarPartida(id, 'noctara', { ola: 1 }, 0)).toBe(1);
		expect(await c.guardarPartida(id, 'noctara', { ola: 2 }, 1)).toBe(2);
		expect(await c.guardarPartida(id, 'noctara', { ola: 9 }, 1)).toBeNull();
		expect(await c.guardarPartida(id, 'noctara', { ola: 9 }, 0)).toBeNull();
		expect(await c.leerPartida(id, 'noctara')).toEqual({ datos: { ola: 2 }, version: 2 });
	});
	it('la biblioteca cuenta solo logros que existen', async () => {
		const { id } = await crear();
		await c.guardarPartida(id, 'noctara', { logros: ['saco', 'saco', 'inventado'] }, 0);
		expect((await c.ficha(id)).logros).toEqual({ noctara: ['saco'] });
	});
	it('no guarda juegos desconocidos ni cosas enormes', async () => {
		const { id } = await crear();
		await expect(c.guardarPartida(id, 'otro', {}, 0)).rejects.toThrow('No conocemos');
		await expect(c.guardarPartida(id, 'noctara', { x: 'a'.repeat(500_000) }, 0)).rejects.toThrow('pesa');
	});
	it('borrar la cuenta se lleva todo', async () => {
		const { id } = await crear();
		const s = await c.abrir(id);
		await c.reclamarClave(id, 'noctara', 'CLAVE-A');
		await c.guardarPartida(id, 'noctara', { a: 1 }, 0);
		await c.borrar(id);
		expect(await c.deQuien(s)).toBeNull();
		expect((await c.leerPartida(id, 'noctara')).datos).toBeNull();
		expect((await crear()).id).not.toBe(id);
	});
});

describe('Google y GitHub', () => {
	const b64 = (x: string | ArrayBuffer) => Buffer.from(x as string).toString('base64url');
	const nonce = 'n'.repeat(48);
	const bueno = { iss: 'https://accounts.google.com', aud: 'cliente-1', exp: 2000, nonce, sub: '123', email: 'Ana@Gmail.com', email_verified: true, given_name: 'Ana' };
	async function google(cambio: object = {}, firmaOtro = false) {
		const par = () => crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']) as Promise<CryptoKeyPair>;
		const k = await par(), otra = await par();
		const cuerpo = `${b64(JSON.stringify({ alg: 'RS256', kid: 'k1' }))}.${b64(JSON.stringify({ ...bueno, ...cambio }))}`;
		const firma = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', (firmaOtro ? otra : k).privateKey, new TextEncoder().encode(cuerpo));
		const jwk = { ...(await crypto.subtle.exportKey('jwk', k.publicKey)), kid: 'k1' };
		return porGoogle(`${cuerpo}.${b64(firma)}`, nonce, 'cliente-1', (async () => Response.json({ keys: [jwk] })) as typeof fetch, 1_000_000);
	}
	it('acepta la ficha buena de Google', async () => {
		expect(await google()).toEqual({ puerta: 'google', sujeto: '123', correo: 'ana@gmail.com', nombre: 'Ana' });
	});
	it.each([['firma de otro', {}, true], ['para otra página', { aud: 'otra' }], ['vencida', { exp: 999 }], ['pedida por otro', { nonce: 'x'.repeat(48) }], ['de otro emisor', { iss: 'https://malo.dev' }], ['correo sin verificar', { email_verified: false }]] as [string, object, boolean?][])('rechaza una ficha con %s', async (_, x, otro) => {
		await expect(google(x, otro)).rejects.toThrow('Google');
	});
	it('GitHub solo vale con el correo principal verificado', async () => {
		const red = (correos: object[], ficha: string | undefined = 'f') => (async (u: string) => Response.json(u.includes('access_token') ? { access_token: ficha } : u.endsWith('/emails') ? correos : { id: 7, login: 'anita' })) as typeof fetch;
		const correo = { email: 'Ana@x.co', primary: true, verified: true };
		expect(await porGitHub('c', 's', 'id', red([{ email: 'b@x.co', primary: false, verified: true }, correo]))).toEqual({ puerta: 'github', sujeto: '7', correo: 'ana@x.co', nombre: 'anita' });
		await expect(porGitHub('c', 's', 'id', red([{ ...correo, verified: false }]))).rejects.toThrow('no está verificado');
		await expect(porGitHub('c', undefined, 'id', red([correo]))).rejects.toThrow('GitHub');
	});
});
