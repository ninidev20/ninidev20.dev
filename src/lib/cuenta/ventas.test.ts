import { createHash, createHmac } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Caja } from './caja';
import { catalogo, NINARIOS, type JuegoDeCuenta, type Moneda } from './catalogo';
import { abrirCesta } from './cesta';
import { COBROS, listo } from './cobros';
import { Cuentas, type Base, type Orden } from './cuentas';
import { tebex } from './tebex';
import { repartir, Ventas } from './ventas';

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
const SECRETO = 'secreto-de-mentira', llaves = { TEBEX_AVISOS: SECRETO };
const conTebex = (cobra: string): JuegoDeCuenta[] =>
	catalogo.map((j) =>
		j.id === 'noctara' ? { ...j, venta: { ...j.venta!, cobra, pronto: false, cobro: { ...j.venta!.cobro, tebex: { pago: 'pkg_1_77', producto: '77' } } } }
		: j
	);

const moneda: Moneda = { ...NINARIOS, abierta: true, paquetes: NINARIOS.paquetes.map((p) => ({ ...p, cobro: { tebex: { pago: `pkg_2_${p.id}`, producto: p.id } } })) };

/** Un aviso como los de docs.tebex.io/developers/webhooks/overview, firmado como dicen allá. */
const pago = (type: string, cambio: object = {}) => ({
	id: 'aviso-1', type, date: '2026-12-27T12:00:00+00:00',
	subject: {
		transaction_id: 'tbx-1', status: { id: 1, description: 'Complete' }, payment_sequence: 'oneoff', price_paid: { amount: 4.99, currency: 'USD' },
		payment_method: { name: 'PayPal', refundable: true }, custom: { cuenta: ana },
		products: [{ id: 77, name: 'Noctara', quantity: 1, paid_price: { amount: 4.99, currency: 'USD' }, custom: null }],
		...cambio
	}
});
const firmar = (cuerpo: string, secreto = SECRETO) => createHmac('sha256', secreto).update(createHash('sha256').update(cuerpo, 'utf8').digest('hex')).digest('hex');
const leer = (x: unknown, firma?: string) => {
	const cuerpo = JSON.stringify(x);
	return tebex.leer(new Headers({ 'x-signature': firma ?? firmar(cuerpo) }), cuerpo, SECRETO);
};
let t: number, db: Base, ana: string, beto: string, v: Ventas, caja: Caja;
/** Todo el camino del aviso: firma, lectura y entrega. */
const llega = async (x: unknown) => repartir('tebex', (await leer(x))!, v, caja);
const probador = async (c: string) => { await v.de(c); await db.prepare('INSERT INTO probadores VALUES (?)').bind(c).run(); };

beforeEach(async () => {
	t = 1e12;
	db = base();
	const c = new Cuentas(db, () => t);
	const crear = (n: string) => c.pasar({ puerta: 'google', sujeto: n, correo: `${n}@ejemplo.com`, nombre: n });
	ana = await crear('ana');
	beto = await crear('beto');
	v = new Ventas(db, () => t, conTebex('tebex'));
	caja = new Caja(db, () => t, conTebex('tebex'), COBROS, moneda);
	vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('los avisos de Tebex', () => {
	it('solo vale lo firmado con nuestro secreto y sin tocar', async () => {
		const x = pago('payment.completed'), cuerpo = JSON.stringify(x);
		expect(await leer(x)).toHaveLength(1);
		expect(await leer(x, firmar(cuerpo, 'otro'))).toBeNull();
		expect(await leer({ ...x, id: 'otro' }, firmar(cuerpo))).toBeNull();
		for (const f of ['', 'zz', 'a'.repeat(63)]) expect(await leer(x, f)).toBeNull();
		expect(await tebex.leer(new Headers(), cuerpo, SECRETO)).toBeNull();
		expect(await tebex.leer(new Headers({ 'x-signature': firmar(cuerpo, '') }), cuerpo, '')).toBeNull();
	});
	it('la firma cuadra con el ejemplo calculado aparte', async () => {
		// Con sha256sum y openssl dgst -sha256 -hmac s, no con este código.
		const firma = '427fbf5d09b56dbd0c55faa40081fd7f7f2ab8a4fbf7b6f24b007d6aba04bd66';
		expect(await tebex.leer(new Headers({ 'x-signature': firma.toUpperCase() }), '{"a":"ñ"}', 's')).toEqual([]);
	});
	it('contesta la comprobación de la dirección con el mismo id, y nada más sin firma', async () => {
		expect(tebex.saludar!(JSON.stringify({ id: '2c116b11-1110-91e0', type: 'validation.webhook', date: '', subject: {} }))).toEqual({ id: '2c116b11-1110-91e0' });
		for (const x of [JSON.stringify(pago('payment.completed')), JSON.stringify({ id: { a: 1 }, type: 'validation.webhook' }), JSON.stringify({ id: '<b>', type: 'validation.webhook' }), 'null', '[]', 'no es json', '']) expect(tebex.saludar!(x), x).toBeNull();
		// Firmado o no, comprobar la dirección no entrega nada.
		expect(await leer({ id: 'abc', type: 'validation.webhook', subject: {} })).toEqual([]);
	});
	it('lo que no es un pago completo ni una devolución no hace nada', async () => {
		for (const x of [pago('payment.declined', { status: { id: 18 } }), pago('payment.completed', { status: { id: 19 } }), pago('payment.dispute.opened'), pago('payment.dispute.won'), pago('payment.dispute.closed'), pago('recurring-payment.renewed'), { id: 'x', type: 'otra.cosa' }, { id: 'x', type: 'payment.completed' }]) expect(await leer(x)).toEqual([]);
	});
});

describe('comprar un juego con Tebex', () => {
	it('la compra firmada abre el juego en su cuenta, una sola vez aunque avisen diez', async () => {
		for (let i = 0; i < 10; i++) expect(await llega(pago('payment.completed'))).toEqual(['listo']);
		expect(await v.de(ana)).toEqual(['noctara']);
		expect(await v.de(beto)).toEqual([]);
		expect((await db.prepare('SELECT COUNT(*) AS n, SUM(centavos) AS c FROM ordenes').bind().first<{ n: number; c: number }>())).toEqual({ n: 1, c: 499 });
	});
	it.each([['un reembolso', 'payment.refunded', 2], ['una disputa perdida', 'payment.dispute.lost', 3], ['una disputa cerrada en contra', 'payment.dispute.closed', 3]])('%s lo cierra, y un aviso viejo no lo revive', async (_, tipo, id) => {
		await llega(pago('payment.completed'));
		await llega(pago(tipo, { status: { id } }));
		expect(await v.de(ana)).toEqual([]);
		await llega(pago('payment.completed'));
		expect(await v.de(ana)).toEqual([]);
	});
	it('si la devolución llega antes que el pago, no se entrega', async () => {
		await llega(pago('payment.refunded', { status: { id: 2 } }));
		await llega(pago('payment.completed'));
		expect(await v.de(ana)).toEqual([]);
	});
	it('una disputa abierta no le quita el juego a nadie', async () => {
		await llega(pago('payment.completed'));
		await llega(pago('payment.dispute.opened'));
		expect(await v.de(ana)).toEqual(['noctara']);
	});
	it('devolver una compra no cierra otra del mismo juego', async () => {
		await llega(pago('payment.completed'));
		await llega(pago('payment.completed', { transaction_id: 'tbx-2' }));
		await llega(pago('payment.refunded', { status: { id: 2 } }));
		expect(await v.de(ana)).toEqual(['noctara']);
	});
	const sobran = async () => (await db.prepare('SELECT ref, sobran FROM ordenes WHERE sobran > 0 AND devuelta IS NULL ORDER BY ref').bind().all<{ ref: string; sobran: number }>()).results.map((x) => [x.ref, x.sobran]);
	it('si cambian la cantidad en Tebex se entrega una copia y queda anotado lo que sobra', async () => {
		const products = [{ id: 77, quantity: 3, paid_price: { amount: 14.97, currency: 'USD' } }];
		for (let i = 0; i < 2; i++) await llega(pago('payment.completed', { products }));
		expect(await v.de(ana)).toEqual(['noctara']);
		expect(await sobran()).toEqual([['tebex:tbx-1:77', 2]]);
		await llega(pago('payment.refunded', { status: { id: 2 }, products }));
		expect([await v.de(ana), await sobran()]).toEqual([[], []]);
	});
	it('pagar otra vez lo que ya se tiene queda anotado para devolverlo, y el juego sigue', async () => {
		await llega(pago('payment.completed'));
		expect(await sobran()).toEqual([]);
		await llega(pago('payment.completed', { transaction_id: 'tbx-2' }));
		expect(await sobran()).toEqual([['tebex:tbx-2:77', 1]]);
		await llega(pago('payment.refunded', { transaction_id: 'tbx-2', status: { id: 2 } }));
		expect([await v.de(ana), await sobran()]).toEqual([['noctara'], []]);
	});
	it('la página de pago no abre para quien ya lo tiene, y vuelve a abrir si lo devolvió', async () => {
		await llega(pago('payment.completed'));
		await expect(v.pagar(ana, 'noctara', llaves)).rejects.toThrow('ya es tuyo');
		expect(await v.pagar(beto, 'noctara', llaves)).toContain('/cuenta/pagar#');
		await llega(pago('payment.refunded', { status: { id: 2 } }));
		expect(await v.pagar(ana, 'noctara', llaves)).toContain('/cuenta/pagar#');
		await db.prepare('INSERT INTO compras VALUES (?, ?, ?, ?, ?)').bind('CLAVE', 'noctara', ana, t, t).run();
		await expect(v.pagar(ana, 'noctara', llaves)).rejects.toThrow('ya es tuyo');
	});
	it('también cuenta como repetido si ya lo había comprado con Polar', async () => {
		await db.prepare('INSERT INTO compras VALUES (?, ?, ?, ?, ?)').bind('CLAVE', 'noctara', ana, t, t).run();
		await llega(pago('payment.completed'));
		expect(await sobran()).toEqual([['tebex:tbx-1:77', 1]]);
	});
	it('sin cuenta, o con una que no existe, el pago queda anotado sin dueño', async () => {
		expect(await llega(pago('payment.completed', { custom: null }))).toEqual(['sin dueño']);
		expect(await llega(pago('payment.completed', { transaction_id: 'tbx-2', custom: { cuenta: 'nadie' } }))).toEqual(['sin dueño']);
		expect(await db.prepare(`SELECT COUNT(*) AS n FROM ordenes WHERE cuenta = ''`).bind().first()).toEqual({ n: 2 });
	});
	it('la cuenta también vale si viene en el producto', async () => {
		await llega(pago('payment.completed', { custom: [], products: [{ id: 77, quantity: 1, custom: { cuenta: ana } }] }));
		expect(await v.de(ana)).toEqual(['noctara']);
	});
	it('un producto ajeno no abre nada', async () => {
		expect(await llega(pago('payment.completed', { products: [{ id: 78, quantity: 1 }, { quantity: 1 }] }))).toEqual(['nada', 'nada']);
		expect(await v.de(ana)).toEqual([]);
	});
	it('un mismo pago puede traer el juego y ninarios, y devolverse entero', async () => {
		const products = [{ id: 77, quantity: 1 }, { id: 500, quantity: 2, paid_price: { amount: 9.98, currency: 'USD' } }];
		expect(await llega(pago('payment.completed', { products }))).toEqual(['listo', 'listo']);
		expect([await v.de(ana), await caja.saldo(ana)]).toEqual([['noctara'], 1000]);
		await llega(pago('payment.refunded', { status: { id: 2 }, products }));
		expect([await v.de(ana), await caja.saldo(ana)]).toEqual([[], 0]);
	});
	it('los ninarios se pueden pagar más de una vez, y cada recibo cuenta', async () => {
		const products = [{ id: 250, quantity: 1, paid_price: { amount: 2.99, currency: 'USD' } }];
		for (const transaction_id of ['tbx-1', 'tbx-2', 'tbx-2']) await llega(pago('payment.completed', { transaction_id, products }));
		expect(await caja.saldo(ana)).toBe(500);
		expect(await v.de(ana)).toEqual([]);
	});
	it('los ninarios de prueba solo le llegan a un probador', async () => {
		const x = pago('payment.completed', { payment_method: { name: 'Test Payments', refundable: true }, products: [{ id: 500, quantity: 1 }] });
		expect(await llega(x)).toEqual(['ensayo']);
		expect(await caja.saldo(ana)).toBe(0);
		await probador(ana);
		expect(await llega(x)).toEqual(['listo']);
		expect(await caja.saldo(ana)).toBe(500);
	});
	it('los pagos de prueba solo le llegan a un probador', async () => {
		const gratis = { payment_method: { name: 'Test Payments', refundable: true } };
		expect(await llega(pago('payment.completed', gratis))).toEqual(['ensayo']);
		expect(await v.de(ana)).toEqual([]);
		await probador(ana);
		expect(await llega(pago('payment.completed', gratis))).toEqual(['listo']);
		expect(await v.de(ana)).toEqual(['noctara']);
	});
	it('al borrar la cuenta el pago queda sin dueño y se puede reembolsar', async () => {
		await llega(pago('payment.completed'));
		await v.borrar(ana);
		expect(await v.de(ana)).toEqual([]);
		await llega(pago('payment.refunded', { status: { id: 2 } }));
		expect(await db.prepare('SELECT cuenta, devuelta FROM ordenes').bind().first()).toEqual({ cuenta: '', devuelta: t });
	});
});

describe('quién cobra', () => {
	it('las compras públicas abren Tebex y ni los probadores pueden forzar Polar', async () => {
		const hoy = new Ventas(db, () => t);
		await probador(ana);
		for (const id of ['noctara', 'heliara', 'zadkira', 'villamona']) {
			expect(await hoy.pagar(beto, id, llaves)).toContain('/cuenta/pagar#');
			await expect(hoy.pagar(ana, id, llaves, 'polar')).rejects.toThrow('no está a la venta');
		}
	});
	it('con la venta en pausa nadie le paga a Polar, ni pidiéndolo por su nombre', async () => {
		const hoy = new Ventas(db, () => t, catalogo.map((j) => j.venta ? { ...j, venta: { ...j.venta, pronto: true } } : j));
		await expect(hoy.pagar(ana, 'noctara', {})).rejects.toThrow('no está a la venta');
		await probador(ana);
		await expect(hoy.pagar(ana, 'noctara', {})).rejects.toThrow('no está a la venta');
		await expect(hoy.pagar(ana, 'noctara', llaves, 'polar')).rejects.toThrow('no está a la venta');
		// La compra de prueba con Tebex sigue.
		expect(await hoy.pagar(ana, 'noctara', llaves, 'tebex')).toContain('/cuenta/pagar#');
	});
	it('si se configura Polar se cobra por ahí, con su mismo enlace de siempre', async () => {
		const hoy = new Ventas(db, () => t, catalogo.map((j) => (j.venta ? { ...j, venta: { ...j.venta, cobra: 'polar', pronto: false } } : j)));
		expect(await hoy.pagar(ana, 'noctara', {})).toBe(catalogo[0].venta!.cobro.polar.pago);
		await expect(hoy.pagar(ana, 'myria', {})).rejects.toThrow('no está a la venta');
		await expect(hoy.pagar(ana, 'noctara', llaves, 'tebex')).rejects.toThrow('no está a la venta');
		await expect(hoy.pagar(ana, 'noctara', llaves, 'constructor')).rejects.toThrow('no está a la venta');
	});
	it('sin el secreto o sin el paquete, Tebex no abre aunque lo pida un probador', async () => {
		await probador(ana);
		const vacio = catalogo.map((j) => (j.venta ? { ...j, venta: { ...j.venta, cobro: { ...j.venta.cobro, tebex: { pago: '', producto: '' } } } } : j));
		await expect(new Ventas(db, () => t, vacio).pagar(ana, 'noctara', llaves, 'tebex')).rejects.toThrow('no se puede pagar');
		// La tienda ya está conectada, pero sin el secreto no abre.
		await expect(new Ventas(db, () => t).pagar(ana, 'noctara', {}, 'tebex')).rejects.toThrow('no se puede pagar');
		await expect(v.pagar(ana, 'noctara', {})).rejects.toThrow('no se puede pagar');
		expect(listo(COBROS, 'tebex', {})).toBeNull();
	});
	it('un probador paga con Tebex mientras a los demás les cobra Polar', async () => {
		const mixta = new Ventas(db, () => t, conTebex('polar'));
		await probador(ana);
		expect(await mixta.pagar(ana, 'noctara', llaves, 'tebex')).toContain('/cuenta/pagar#');
		expect(await mixta.pagar(beto, 'noctara', llaves)).toContain('buy.polar.sh');
		await expect(mixta.pagar(beto, 'noctara', llaves, 'tebex')).rejects.toThrow('no está a la venta');
	});
	it('un juego que solo cobra Tebex se ensaya en pausa, y solo lo hace un probador', async () => {
		const tres = ['heliara', 'zadkira', 'villamona'];
		const listos = catalogo.map((j) => { const i = tres.indexOf(j.id); return i < 0 ? j : { ...j, venta: { ...j.venta!, pronto: true, cobro: { tebex: { pago: `${90 + i}`, producto: `${90 + i}` } } } }; });
		v = new Ventas(db, () => t, listos);
		await probador(ana);
		for (const [i, id] of tres.entries()) {
			for (const [quien, con] of [[ana, undefined], [ana, 'polar'], [ana, 'constructor'], [beto, undefined], [beto, 'tebex']] as const) await expect(v.pagar(quien, id, llaves, con), `${id} ${con}`).rejects.toThrow('no está a la venta');
			expect(await v.pagar(ana, id, llaves, 'tebex')).toContain('/cuenta/pagar#');
			await llega(pago('payment.completed', { transaction_id: `tbx-${id}`, products: [{ id: 90 + i, quantity: 1 }] }));
			expect(await v.de(ana)).toEqual([id]);
			await llega(pago('payment.refunded', { transaction_id: `tbx-${id}`, status: { id: 2 }, products: [{ id: 90 + i, quantity: 1 }] }));
			expect(await v.de(ana)).toEqual([]);
		}
	});
	it('sin la pausa, lo que cobra Tebex lo compra cualquiera', async () => {
		const abierto = catalogo.map((j) => (j.id === 'heliara' ? { ...j, venta: { ...j.venta!, pronto: false, cobro: { tebex: { pago: '90', producto: '90' } } } } : j));
		expect(await new Ventas(db, () => t, abierto).pagar(beto, 'heliara', llaves)).toContain('/cuenta/pagar#');
	});
	it('nadie puede fingir un aviso de Polar', async () => {
		expect(await COBROS.polar.leer(new Headers({ 'x-signature': firmar('{}', '') }), '{}', '')).toBeNull();
	});
});

describe('la cesta', () => {
	const sitio = 'https://ninidev20.dev';
	let pedidos: { url: string; cuerpo: Record<string, unknown> }[];
	const red = (checkout = 'https://checkout.tebex.io/checkout/1a-ff', estado = 200) => (async (url: string, o: RequestInit) => {
		pedidos.push({ url, cuerpo: JSON.parse(String(o.body)) as Record<string, unknown> });
		return Response.json({ data: { ident: '1a-ff', links: { checkout } } }, { status: estado });
	}) as unknown as typeof fetch;
	const de = async (con = 'noctara') => new URLSearchParams((await v.pagar(ana, con, llaves)).split('#')[1]);
	beforeEach(() => { pedidos = []; });

	it('lleva el paquete, la cuenta y a dónde volver', async () => {
		expect(await abrirCesta(await de(), sitio, 'tienda-1', red())).toBe('https://checkout.tebex.io/checkout/1a-ff');
		expect(pedidos).toEqual([
			{ url: 'https://headless.tebex.io/api/accounts/tienda-1/baskets', cuerpo: { complete_url: `${sitio}/cuenta?gracias=noctara&por=tebex`, cancel_url: `${sitio}/cuenta`, complete_auto_redirect: true, custom: { cuenta: ana } } },
			{ url: 'https://headless.tebex.io/api/baskets/1a-ff/packages', cuerpo: { package_id: 'pkg_1_77', quantity: 1, custom: { cuenta: ana } } }
		]);
	});
	it('los ninarios vuelven a la tienda del juego, o a la cuenta si se pagaron ahí', async () => {
		const ir = async (juego?: string) => abrirCesta(new URLSearchParams((await caja.pagar(ana, juego, '500', llaves)).split('#')[1]), sitio, 'tienda-1', red());
		await ir('pumzaka');
		expect(pedidos[0].cuerpo).toMatchObject({ complete_url: `${sitio}/pumzaka/?monedas`, cancel_url: `${sitio}/pumzaka/?tienda` });
		pedidos = [];
		await ir();
		expect(pedidos[0].cuerpo).toMatchObject({ complete_url: `${sitio}/cuenta?tenia=0`, cancel_url: `${sitio}/cuenta` });
		expect(pedidos[1].cuerpo).toMatchObject({ package_id: 'pkg_2_500' });
	});
	it('sin tienda no le habla a Tebex', async () => {
		await expect(abrirCesta(await de(), sitio, '', red())).rejects.toThrow('No se cobró nada');
		expect(pedidos).toEqual([]);
	});
	it('no se deja llevar a otro sitio ni al ir ni al volver', async () => {
		const q = await de();
		for (const x of ['https://malo.dev/', '//malo.dev', 'javascript:alert(1)', 'http://', '\\\\malo.dev']) {
			q.set('vuelta', x);
			await abrirCesta(q, sitio, 'tienda-1', red());
			expect(String(pedidos.at(-2)!.cuerpo.complete_url), x).toBe(`${sitio}/cuenta`);
		}
		for (const x of ['https://tebex.io.malo.dev/x', 'https://malotebex.io/x', 'http://checkout.tebex.io/x', '']) await expect(abrirCesta(await de(), sitio, 'tienda-1', red(x)), x).rejects.toThrow('No se cobró nada');
	});
	it('si Tebex falla, lo dice y no manda a ningún lado', async () => {
		await expect(abrirCesta(await de(), sitio, 'tienda-1', red(undefined, 422))).rejects.toThrow('No se cobró nada');
		await expect(abrirCesta(await de(), sitio, 'tienda-1', (async () => { throw new Error('red'); }) as unknown as typeof fetch)).rejects.toThrow('No se cobró nada');
	});
});

describe('invitados a un juego completo', () => {
	const invitar = async (correo: string, juego: string) => { await v.de(ana); await db.prepare('INSERT OR IGNORE INTO invitados (correo, juego) VALUES (?, ?)').bind(correo, juego).run(); };
	it('nadie está invitado hasta que se anota', async () => {
		expect(await v.invitado(ana)).toEqual([]);
	});
	it('abre solo lo anotado y solo a esa cuenta, aunque el correo se anote con mayúsculas', async () => {
		await invitar('Ana@Ejemplo.com', 'zadkira');
		await invitar('ana@ejemplo.com', 'zadkira');
		await invitar('ana@ejemplo.com', 'villamona');
		expect((await v.invitado(ana)).sort()).toEqual(['villamona', 'zadkira']);
		expect(await v.invitado(beto)).toEqual([]);
	});
	it('se puede invitar a quien todavía no tiene cuenta', async () => {
		await invitar('caro@ejemplo.com', 'zadkira');
		const caro = await new Cuentas(db, () => t).pasar({ puerta: 'google', sujeto: 'caro', correo: 'caro@ejemplo.com', nombre: 'caro' });
		expect(await v.invitado(caro)).toEqual(['zadkira']);
	});
	it('una invitación no es una compra', async () => {
		await invitar('ana@ejemplo.com', 'noctara');
		expect(await v.de(ana)).toEqual([]);
		await expect(v.pagar(ana, 'noctara', {})).rejects.toMatchObject({ estado: 503 });
	});
	it('al borrar la cuenta se va también su correo', async () => {
		await invitar('ana@ejemplo.com', 'zadkira');
		await invitar('beto@ejemplo.com', 'zadkira');
		await v.borrar(ana);
		expect((await db.prepare('SELECT correo FROM invitados').bind().all()).results).toEqual([{ correo: 'beto@ejemplo.com' }]);
	});
});
