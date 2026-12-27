import { createHmac } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import { Caja, DEVOLVER, TOPE_MES } from './caja';
import { catalogo, daMonedas, type JuegoDeCuenta } from './catalogo';
import { COBROS, type Aviso } from './cobros';
import type { Base, Orden } from './cuentas';

const DIA = 86_400_000;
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
const pumzaka = catalogo.find((j) => j.id === 'pumzaka')!, m = pumzaka.monedero!;
const juego: JuegoDeCuenta = { ...pumzaka, monedero: { ...m, abierta: true, paquetes: m.paquetes.map((p) => ({ ...p, cobro: { polar: { pago: `https://buy.polar.sh/${p.id}`, producto: `prod-${p.id}` } } })) } };
const llaves = { POLAR_AVISOS: 'whsec_c2VjcmV0bw==' };
let t: number, db: Base, c: Caja;
const paga = (orden: string, cuenta = 'ana', paquete = '500', centavos = 499) => c.aviso('polar', { que: 'pagada', orden, producto: `prod-${paquete}`, cuenta, centavos });
const devuelve = (orden: string, parte = 1) => c.aviso('polar', { que: 'devuelta', orden, producto: 'prod-500', cuenta: 'ana', centavos: 499, parte });
const mias = async (cuenta = 'ana') => (await c.vista(cuenta, 'pumzaka', llaves)).cuenta!.cosas.map((x) => x.id);

beforeEach(() => {
	t = 1e12;
	db = base();
	c = new Caja(db, () => t, [juego]);
});

describe('la tienda de monedas', () => {
	it('sale apagada, con precios que no dejan picos', () => {
		expect(catalogo.filter((j) => j.monedero && daMonedas(j.monedero))).toEqual([]);
		for (const p of [...m.cosas.map((x) => x.precio), ...m.paquetes.map((x) => x.monedas)]) expect(p % 250).toBe(0);
		expect(new Set(m.cosas.map((x) => x.id)).size).toBe(m.cosas.length);
	});
	it('sin quien cobre o sin el secreto no se vende, pero lo que ya se tiene sigue sirviendo', async () => {
		await paga('1');
		await expect(c.pagar('ana', 'pumzaka', '500', {})).rejects.toThrow('Todavía no');
		expect((await c.vista(null, 'pumzaka', {})).abierta).toBe(false);
		const cerrada = new Caja(db, () => t, [pumzaka]);
		await expect(cerrada.pagar('ana', 'pumzaka', '500', llaves)).rejects.toThrow('Todavía no');
		await cerrada.canjear('ana', 'pumzaka', 'tucan', 250);
		expect(await cerrada.saldo('ana', 'pumzaka')).toBe(250);
	});
	it('la página de pago va marcada con la cuenta', async () => {
		expect(await c.pagar('ana', 'pumzaka', '1000', llaves)).toBe('https://buy.polar.sh/1000?reference_id=ana');
		await expect(c.pagar('ana', 'pumzaka', '7', llaves)).rejects.toThrow('no existe');
		await expect(c.pagar('ana', 'noctara', '500', llaves)).rejects.toThrow('no tiene tienda');
	});
	it('cada orden paga una sola vez, aunque avisen diez', async () => {
		for (let i = 0; i < 10; i++) expect(await paga('1')).toBe('listo');
		expect(await c.saldo('ana', 'pumzaka')).toBe(500);
		await paga('2');
		expect(await c.saldo('ana', 'pumzaka')).toBe(1000);
		expect(await c.saldo('beto', 'pumzaka')).toBe(0);
	});
	it('un pago de otro producto o sin cuenta no le cae a nadie', async () => {
		expect(await c.aviso('polar', { que: 'pagada', orden: '9', producto: 'noctara', cuenta: 'ana', centavos: 499 })).toBe('nada');
		expect(await c.aviso('polar', { que: 'pagada', orden: '9', producto: '', cuenta: 'ana', centavos: 499 })).toBe('nada');
		expect(await paga('8', '')).toBe('sin dueño');
		expect(await c.saldo('ana', 'pumzaka')).toBe(0);
	});
	it('se compra con monedas, una sola vez y al precio que se vio', async () => {
		await expect(c.canjear('ana', 'pumzaka', 'tucan', 250)).rejects.toThrow('Te faltan 250 chenchenes');
		await paga('1');
		await expect(c.canjear('ana', 'pumzaka', 'tucan', 1)).rejects.toThrow('cambió');
		await expect(c.canjear('ana', 'pumzaka', 'oro', 1)).rejects.toThrow('no se vende');
		await c.canjear('ana', 'pumzaka', 'tucan', 250);
		await expect(c.canjear('ana', 'pumzaka', 'tucan', 250)).rejects.toThrow('ya es tuya');
		await c.canjear('ana', 'pumzaka', 'volcan', 250);
		await expect(c.canjear('ana', 'pumzaka', 'mango', 250)).rejects.toThrow('Te faltan 250');
		expect(await mias()).toEqual(['volcan', 'tucan']);
		expect(await c.resumen('ana')).toEqual({ pumzaka: { saldo: 0, cosas: ['tucan', 'volcan'] } });
	});
	it('dos toques a la vez no gastan lo que no hay', async () => {
		await paga('1');
		const r = await Promise.allSettled(['arcade', 'neon', 'dragon', 'arcade'].map((x) => c.canjear('ana', 'pumzaka', x, 500)));
		expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
		expect(await c.saldo('ana', 'pumzaka')).toBe(0);
	});
	it('devolver regresa las monedas, por siete días y sin alquilar', async () => {
		await paga('1');
		await c.canjear('ana', 'pumzaka', 'tucan', 250);
		await expect(c.devolver('beto', 'pumzaka', 'tucan')).rejects.toThrow('no lo tienes');
		for (let i = 0; i < DEVOLVER.veces; i++) {
			if (i) await c.canjear('ana', 'pumzaka', 'tucan', 250);
			await c.devolver('ana', 'pumzaka', 'tucan');
			expect(await c.saldo('ana', 'pumzaka')).toBe(500);
		}
		await c.canjear('ana', 'pumzaka', 'tucan', 250);
		await expect(c.devolver('ana', 'pumzaka', 'tucan')).rejects.toThrow('Ya devolviste');
		t += DEVOLVER.cada * DIA;
		await expect(c.devolver('ana', 'pumzaka', 'tucan')).rejects.toThrow('Ya pasaron');
		expect((await c.vista('ana', 'pumzaka', llaves)).cuenta!.cosas[0].devolverHasta).toBe(0);
	});
	it('un reembolso se lleva las monedas y, si ya se gastaron, lo último que se compró', async () => {
		await paga('1');
		await paga('2');
		await c.canjear('ana', 'pumzaka', 'arcade', 500);
		await c.canjear('ana', 'pumzaka', 'tucan', 250);
		await devuelve('1');
		await devuelve('1');
		expect(await mias()).toEqual(['arcade']);
		expect(await c.saldo('ana', 'pumzaka')).toBe(0);
		// Devolver la mitad del segundo pago también cuenta, y un aviso viejo no la deshace.
		await devuelve('2', 0.5);
		await devuelve('2', 0.2);
		expect(await mias()).toEqual([]);
		expect(await c.saldo('ana', 'pumzaka')).toBe(250);
	});
	it('si el reembolso llega antes que el pago, no se entrega nada', async () => {
		await devuelve('1');
		await paga('1');
		expect(await c.saldo('ana', 'pumzaka')).toBe(0);
	});
	it('hay un tope al mes, y se libera solo', async () => {
		for (let i = 0; i < 2; i++) await paga(`g${i}`, 'ana', '2500', 1999);
		await expect(c.pagar('ana', 'pumzaka', '2500', llaves)).rejects.toThrow(`$${TOPE_MES / 100}`);
		expect(await c.pagar('ana', 'pumzaka', '1000', llaves)).toContain('1000');
		t += 31 * DIA;
		expect(await c.pagar('ana', 'pumzaka', '2500', llaves)).toContain('2500');
	});
	it('el arte de paga solo le llega a quien lo compró, mientras lo tenga', async () => {
		await c.saldo('ana', 'pumzaka');
		for (const x of ['libre', 'tucan', 'volcan']) await db.prepare('INSERT INTO arte VALUES (?, ?, ?)').bind('pumzaka', x, `arte-${x}`).run();
		expect(await c.arte(null, 'pumzaka')).toEqual({ libre: 'arte-libre' });
		expect(await c.arte('ana', 'pumzaka')).toEqual({});
		await paga('1');
		await c.canjear('ana', 'pumzaka', 'tucan', 250);
		expect(await c.arte('ana', 'pumzaka')).toEqual({ tucan: 'arte-tucan' });
		expect(await c.arte('beto', 'pumzaka')).toEqual({});
		await c.devolver('ana', 'pumzaka', 'tucan');
		expect(await c.arte('ana', 'pumzaka')).toEqual({});
	});
	it('al borrar la cuenta queda el pago sin dueño, y nada más', async () => {
		await paga('1');
		await c.canjear('ana', 'pumzaka', 'tucan', 250);
		await c.borrar('ana');
		expect(await c.resumen('ana')).toEqual({});
		await devuelve('1');
		expect(await c.saldo('ana', 'pumzaka')).toBe(0);
	});
});

describe('los avisos de Polar', () => {
	const orden = (type: string, x: object = {}) => JSON.stringify({ type, data: { id: 'o1', product_id: 'prod-500', status: 'paid', net_amount: 499, refunded_amount: 0, metadata: { reference_id: 'ana' }, ...x } });
	const leer = (cuerpo: string, { secreto = 'whsec_c2VjcmV0bw==', vieja = false, hora = t / 1000, cambia = cuerpo } = {}) => {
		const llave = vieja ? Buffer.from(secreto) : Buffer.from(secreto.slice(6), 'base64');
		const firma = createHmac('sha256', llave).update(`e1.${hora}.${cuerpo}`).digest('base64');
		return COBROS.polar.leer(new Headers({ 'webhook-id': 'e1', 'webhook-timestamp': String(hora), 'webhook-signature': `v1,AAAA v1,${firma}` }), cambia, llaves.POLAR_AVISOS, t);
	};
	it('acepta la firma nueva y la de antes', async () => {
		const bueno: Aviso = { que: 'pagada', orden: 'o1', producto: 'prod-500', cuenta: 'ana', centavos: 499 };
		expect(await leer(orden('order.paid'))).toEqual(bueno);
		expect(await leer(orden('order.paid'), { vieja: true })).toEqual(bueno);
	});
	it('rechaza otra firma, un cuerpo cambiado, uno viejo o sin cabezas', async () => {
		const o = orden('order.paid');
		expect(await leer(o, { secreto: 'whsec_b3Rybw==' })).toBeNull();
		expect(await leer(o, { cambia: o.replace('ana', 'eva') })).toBeNull();
		expect(await leer(o, { hora: t / 1000 - 600 })).toBeNull();
		expect(await COBROS.polar.leer(new Headers(), o, llaves.POLAR_AVISOS, t)).toBeNull();
	});
	it('entiende devoluciones enteras y a medias, y deja pasar lo demás', async () => {
		expect(await leer(orden('order.refunded', { status: 'refunded', refunded_amount: 499 }))).toMatchObject({ que: 'devuelta', parte: 1 });
		expect(await leer(orden('order.refunded', { status: 'partially_refunded', net_amount: 1000, refunded_amount: 250 }))).toMatchObject({ parte: 0.25 });
		expect(await leer(orden('order.refunded', { net_amount: 0 }))).toMatchObject({ parte: 1 });
		expect(await leer(orden('order.updated'))).toEqual({ que: 'nada' });
	});
});
