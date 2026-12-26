import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import { catalogo, seVende } from './catalogo';
import { apodo, Cuentas, MUDANZAS, SESION, type Base, type Orden } from './cuentas';
import { Llavero } from './llavero.prueba';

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
const sitio = { origen: 'https://ninidev20.dev', rp: 'ninidev20.dev' };
const ORG = 'org-1';
const juegos = catalogo.map((j) => (j.id === 'noctara' ? { ...j, venta: { precio: '4.99 USD', pago: 'https://buy.polar.sh/x', beneficio: 'ben-1' } } : j));

let t: number, c: Cuentas, buenas: Set<string>, caida: boolean, pedidos: string[];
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
const crear = async (nombre = 'Ana', l = new Llavero(sitio.origen)) => ({ l, id: await c.guardarLlave('crear', l.crear((await c.pedirCrear(nombre, sitio)) as never) as never, sitio) });

beforeEach(() => {
	t = 1e12; buenas = new Set(['CLAVE-A']); caida = false; pedidos = [];
	c = new Cuentas(base(), () => t, polar, ORG, juegos);
});

describe('entrar', () => {
	it('se crea con la llave del aparato y se vuelve a entrar con ella', async () => {
		const { l, id } = await crear('  Ana\n Díaz ');
		expect((await c.ficha(id)).nombre).toBe('Ana Díaz');
		expect(await c.entrar(l.entrar((await c.pedirEntrar(sitio)) as never) as never, sitio)).toBe(id);
	});
	it('un reto sirve una sola vez y vence', async () => {
		const { l } = await crear();
		const r = l.entrar((await c.pedirEntrar(sitio)) as never) as never;
		await c.entrar(r, sitio);
		await expect(c.entrar(r, sitio)).rejects.toThrow('Se tardó');
		const tarde = l.entrar((await c.pedirEntrar(sitio)) as never) as never;
		t += 6 * 60_000;
		await expect(c.entrar(tarde, sitio)).rejects.toThrow('Se tardó');
	});
	it('no acepta una llave ajena, de otro dominio ni inventada', async () => {
		await crear();
		await expect(c.entrar(new Llavero(sitio.origen).entrar((await c.pedirEntrar(sitio)) as never) as never, sitio)).rejects.toThrow('no tiene cuenta');
		await expect(crear('X', new Llavero('https://trampa.dev'))).rejects.toThrow('no sirvió');
		await expect(c.entrar({} as never, sitio)).rejects.toThrow('no sirvió');
	});
	it('nadie agrega su llave a la cuenta de otra persona', async () => {
		const a = await crear(), b = await crear('Beto'), mia = new Llavero(sitio.origen);
		const r = mia.crear((await c.pedirLlave(a.id, sitio)) as never) as never;
		await expect(c.guardarLlave('llave', r, sitio, b.id)).rejects.toThrow('Vuelve a entrar');
		await c.guardarLlave('llave', mia.crear((await c.pedirLlave(a.id, sitio)) as never) as never, sitio, a.id);
		expect((await c.ficha(a.id)).llaves).toHaveLength(2);
	});
	it('el código abre la cuenta en otro aparato una sola vez, y el nuevo anula el viejo', async () => {
		const { id } = await crear();
		const viejo = await c.darCodigo(id), nuevo = await c.darCodigo(id);
		await expect(c.usarCodigo(viejo)).rejects.toThrow('no sirve');
		expect(await c.usarCodigo(nuevo.toLowerCase().replace('-', ' '))).toBe(id);
		await expect(c.usarCodigo(nuevo)).rejects.toThrow('no sirve');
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
	});
	it('la venta sigue apagada hasta tener los datos de Polar', () => {
		expect(catalogo.filter((j) => seVende(j))).toEqual([]);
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
		const { id, l } = await crear();
		const s = await c.abrir(id);
		await c.reclamarClave(id, 'noctara', 'CLAVE-A');
		await c.guardarPartida(id, 'noctara', { a: 1 }, 0);
		await c.borrar(id);
		expect(await c.deQuien(s)).toBeNull();
		expect((await c.leerPartida(id, 'noctara')).datos).toBeNull();
		await expect(c.entrar(l.entrar((await c.pedirEntrar(sitio)) as never) as never, sitio)).rejects.toThrow('no tiene cuenta');
	});
});
