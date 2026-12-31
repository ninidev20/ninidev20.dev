import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import { Caja, DEVOLVER, TOPE_MES } from './caja';
import { catalogo, daMonedas, NINARIOS, type JuegoDeCuenta, type Moneda } from './catalogo';
import { COBROS, listo, type Cobros } from './cobros';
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
const pumzaka = catalogo.find((j) => j.id === 'pumzaka')!, m = pumzaka.tienda!;
/** Otro juego con tienda, para ver que el saldo es uno solo. */
const otro: JuegoDeCuenta = { id: 'otro', nombre: 'Otro', jugar: '/otro/', imagen: '', nota: '', tienda: { que: 'gorros', cosas: [{ id: 'gorro', nombre: 'Gorro', precio: 250 }] } };
const moneda: Moneda = { ...NINARIOS, cobra: 'ensayo', abierta: true, paquetes: NINARIOS.paquetes.map((p) => ({ ...p, cobro: { ensayo: { pago: `https://pago.prueba/${p.id}`, producto: `prod-${p.id}` } } })) };
/** Quien cobra, de mentira: aquí se prueba la caja, no a la empresa. */
const cobros: Cobros = { ensayo: { nombre: 'Ensayo', secreto: 'ENSAYO', abrir: async (p) => `${p.pago}?cuenta=${p.cuenta}`, leer: async () => null } };
const llaves = { ENSAYO: 'si' };
let t: number, db: Base, c: Caja;
const paga = (orden: string, cuenta = 'ana', paquete = '500', centavos = 499) => c.aviso('ensayo', { que: 'pagada', orden, producto: `prod-${paquete}`, cuenta, centavos });
const devuelve = (orden: string, parte = 1) => c.aviso('ensayo', { que: 'devuelta', orden, producto: 'prod-500', cuenta: 'ana', centavos: 499, parte });
const mias = async (cuenta = 'ana') => (await c.vista(cuenta, 'pumzaka', llaves)).cuenta!.cosas.map((x) => x.id);

beforeEach(() => {
	t = 1e12;
	db = base();
	c = new Caja(db, () => t, [pumzaka, otro], cobros, moneda);
});

describe('la tienda de monedas', () => {
	it('sale abierta, con los precios confirmados y sin picos', () => {
		expect(daMonedas(NINARIOS)).toBe(true);
		expect(NINARIOS.paquetes.map((p) => [p.monedas, p.centavos])).toEqual([[250, 299], [500, 499], [1000, 899], [2500, 1999], [5500, 3999]]);
		for (const p of [...m.cosas.map((x) => x.precio), ...m.pases!.map((x) => x.precio), ...NINARIOS.paquetes.map((x) => x.monedas)]) expect(p % 250).toBe(0);
		expect(new Set(m.cosas.map((x) => x.id)).size).toBe(m.cosas.length);
		// Cada paquete cabe en el tope del mes, y ningún pase se llama igual que otro: con su id se guarda lo que regaló.
		for (const p of NINARIOS.paquetes) expect(p.centavos).toBeLessThanOrEqual(TOPE_MES);
		const pases = catalogo.flatMap((j) => j.tienda?.pases?.map((p) => p.id) ?? []);
		expect(new Set(pases).size).toBe(pases.length);
	});
	it('encenderla sin los números de los paquetes no vende nada', async () => {
		const incompleta = { ...NINARIOS, abierta: true, paquetes: NINARIOS.paquetes.map(p => ({ ...p, cobro: {} })) };
		expect(daMonedas(incompleta)).toBe(false);
		expect(listo(COBROS, 'constructor', llaves)).toBeNull();
		const hoy = new Caja(db, () => t, catalogo, COBROS, incompleta);
		expect((await hoy.vista(null, 'pumzaka', { TEBEX_AVISOS: 'si' })).abierta).toBe(false);
		// Ni un probador paga lo que no tiene paquete.
		await expect(hoy.pagar('ana', undefined, '500', { TEBEX_AVISOS: 'si' }, true)).rejects.toThrow('Todavía no se venden ninarios');
	});
	it('un probador paga antes de que se vendan; los demás no', async () => {
		const cerrada = new Caja(db, () => t, [pumzaka], cobros, { ...moneda, abierta: false });
		await expect(cerrada.pagar('ana', 'pumzaka', '500', llaves)).rejects.toThrow('Todavía no');
		expect(await cerrada.pagar('ana', undefined, '500', llaves, true)).toContain('/500');
	});
	it('el saldo es uno solo: se paga en un juego y se gasta en otro', async () => {
		await paga('1');
		await c.canjear('ana', 'pumzaka', 'tucan', 250);
		await c.canjear('ana', 'otro', 'gorro', 250);
		await expect(c.canjear('ana', 'pumzaka', 'volcan', 250)).rejects.toThrow('Te faltan 250');
		expect((await c.vista('ana', 'otro', llaves)).cuenta).toMatchObject({ saldo: 0, pagos: [{ monedas: 500 }], cosas: [{ id: 'gorro' }] });
		expect(await c.resumen('ana')).toEqual({ saldo: 0, cosas: { pumzaka: ['tucan'], otro: ['gorro'] } });
		// Lo comprado en un juego no se devuelve desde otro, y un reembolso se lleva lo último, sea de donde sea.
		await expect(c.devolver('ana', 'pumzaka', 'gorro')).rejects.toThrow('no se devuelve');
		await devuelve('1', 0.5);
		expect(await c.resumen('ana')).toEqual({ saldo: 0, cosas: { pumzaka: ['tucan'] } });
	});
	it('sin quien cobre o sin el secreto no se vende, pero lo que ya se tiene sigue sirviendo', async () => {
		await paga('1');
		await expect(c.pagar('ana', 'pumzaka', '500', {})).rejects.toThrow('Todavía no');
		expect((await c.vista(null, 'pumzaka', {})).abierta).toBe(false);
		const cerrada = new Caja(db, () => t, [pumzaka], cobros, { ...moneda, abierta: false });
		await expect(cerrada.pagar('ana', 'pumzaka', '500', llaves)).rejects.toThrow('Todavía no');
		await cerrada.canjear('ana', 'pumzaka', 'tucan', 250);
		expect(await cerrada.saldo('ana')).toBe(250);
	});
	it('la página de pago va marcada con la cuenta', async () => {
		expect(await c.pagar('ana', 'pumzaka', '1000', llaves)).toBe('https://pago.prueba/1000?cuenta=ana');
		await expect(c.pagar('ana', 'pumzaka', '7', llaves)).rejects.toThrow('no existe');
		await expect(c.pagar('ana', 'noctara', '500', llaves)).rejects.toThrow('no tiene tienda');
	});
	it('cada orden paga una sola vez, aunque avisen diez', async () => {
		for (let i = 0; i < 10; i++) expect(await paga('1')).toBe('listo');
		expect(await c.saldo('ana')).toBe(500);
		await paga('2');
		expect(await c.saldo('ana')).toBe(1000);
		expect(await c.saldo('beto')).toBe(0);
	});
	it('dos paquetes en un mismo pago son el doble de monedas', async () => {
		await c.aviso('ensayo', { que: 'pagada', orden: '1', producto: 'prod-500', cuenta: 'ana', centavos: 998, cantidad: 2 });
		expect(await c.saldo('ana')).toBe(1000);
		await c.aviso('ensayo', { que: 'devuelta', orden: '1', producto: 'prod-500', cuenta: 'ana', centavos: 998, cantidad: 2, parte: 1 });
		expect(await c.saldo('ana')).toBe(0);
	});
	it('un pago de otro producto o sin cuenta no le cae a nadie', async () => {
		expect(await c.aviso('ensayo', { que: 'pagada', orden: '9', producto: 'noctara', cuenta: 'ana', centavos: 499 })).toBe('nada');
		expect(await c.aviso('ensayo', { que: 'pagada', orden: '9', producto: '', cuenta: 'ana', centavos: 499 })).toBe('nada');
		expect(await paga('8', '')).toBe('sin dueño');
		expect(await c.saldo('ana')).toBe(0);
	});
	it('se compra con monedas, una sola vez y al precio que se vio', async () => {
		await expect(c.canjear('ana', 'pumzaka', 'tucan', 250)).rejects.toThrow('Te faltan 250 ninarios');
		await paga('1');
		await expect(c.canjear('ana', 'pumzaka', 'tucan', 1)).rejects.toThrow('cambió');
		await expect(c.canjear('ana', 'pumzaka', 'oro', 1)).rejects.toThrow('no se vende');
		await c.canjear('ana', 'pumzaka', 'tucan', 250);
		await expect(c.canjear('ana', 'pumzaka', 'tucan', 250)).rejects.toThrow('ya es tuya');
		await c.canjear('ana', 'pumzaka', 'volcan', 250);
		await expect(c.canjear('ana', 'pumzaka', 'mango', 250)).rejects.toThrow('Te faltan 250');
		expect(await mias()).toEqual(['volcan', 'tucan']);
		expect(await c.resumen('ana')).toEqual({ saldo: 0, cosas: { pumzaka: ['tucan', 'volcan'] } });
	});
	it('dos toques a la vez no gastan lo que no hay', async () => {
		await paga('1');
		const r = await Promise.allSettled(['arcade', 'neon', 'dragon', 'arcade'].map((x) => c.canjear('ana', 'pumzaka', x, 500)));
		expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
		expect(await c.saldo('ana')).toBe(0);
	});
	it('devolver regresa las monedas, por siete días y sin alquilar', async () => {
		await paga('1');
		await c.canjear('ana', 'pumzaka', 'tucan', 250);
		await expect(c.devolver('beto', 'pumzaka', 'tucan')).rejects.toThrow('no lo tienes');
		for (let i = 0; i < DEVOLVER.veces; i++) {
			if (i) await c.canjear('ana', 'pumzaka', 'tucan', 250);
			await c.devolver('ana', 'pumzaka', 'tucan');
			expect(await c.saldo('ana')).toBe(500);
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
		expect(await c.saldo('ana')).toBe(0);
		// Devolver la mitad del segundo pago también cuenta, y un aviso viejo no la deshace.
		await devuelve('2', 0.5);
		await devuelve('2', 0.2);
		expect(await mias()).toEqual([]);
		expect(await c.saldo('ana')).toBe(250);
	});
	it('si el reembolso llega antes que el pago, no se entrega nada', async () => {
		await devuelve('1');
		await paga('1');
		expect(await c.saldo('ana')).toBe(0);
	});
	it('hay un tope al mes, y se libera solo', async () => {
		for (let i = 0; i < 2; i++) await paga(`g${i}`, 'ana', '2500', 1999);
		await expect(c.pagar('ana', 'pumzaka', '2500', llaves)).rejects.toThrow(`$${TOPE_MES / 100}`);
		expect(await c.pagar('ana', 'pumzaka', '1000', llaves)).toContain('1000');
		t += 31 * DIA;
		expect(await c.pagar('ana', 'pumzaka', '2500', llaves)).toContain('2500');
	});
	it('el arte de paga solo le llega a quien lo compró, mientras lo tenga', async () => {
		await c.saldo('ana');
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
		expect(await c.resumen('ana')).toEqual({ saldo: 0, cosas: {} });
		await devuelve('1');
		expect(await c.saldo('ana')).toBe(0);
	});
});

describe('el pase de batalla', () => {
	const pase = m.pases![0], INICIO = Date.parse('2027-02-05T05:00:00Z');
	const conPase: JuegoDeCuenta = { ...pumzaka, tienda: { ...m, pases: [{ ...pase, desde: '2027-02-05' }] } };
	const dia = (n: number, horas = 12) => (t = INICIO + (n - 1) * DIA + horas * 3_600_000);
	const ver = async (cuenta = 'ana') => (await c.vista(cuenta, 'pumzaka', llaves)).pase!;
	const saldo = () => c.saldo('ana');
	const compra = async () => { await paga('1'); await c.canjear('ana', 'pumzaka', 'pase-1', 500); };
	beforeEach(() => { c = new Caja(db, () => t, [conPase], cobros, moneda); dia(1); });

	it('respeta la compra del último instante de 2027 aunque se recoja en 2028', async () => {
		t = Date.parse('2028-01-01T04:59:59.999Z');
		await compra();
		t++;
		expect((await ver()).dias[0][0]).toBe('pinta-21');
		await c.recoger('ana', 'pumzaka');
		expect(await mias()).toContain('pinta-21');
		expect((await ver()).recogidos).toContain('p1');
	});
	it('a medianoche de Panamá sustituye Fundador por 50 sin quitar el premio gratis', async () => {
		t = Date.parse('2028-01-01T05:00:00Z');
		await compra();
		expect((await ver()).dias[0]).toEqual([50, 'espray-8']);
		await c.recoger('ana', 'pumzaka');
		expect(await mias()).not.toContain('pinta-21');
		expect((await ver()).recogidos).toContain('p1');
	});
	it('treinta días, un premio fijo cada uno y ninguno repetido', async () => {
		const lanzamiento = new Caja(db, () => Date.parse('2026-12-31T05:00:00Z'));
		const vista = await lanzamiento.vista('ana', 'pumzaka', { TEBEX_AVISOS: 'si' });
		expect(vista.pase).toMatchObject({ hoy: 1, precio: 500, directo: true });
		expect(vista.abierta).toBe(true);
		const todos = pase.dias.flat();
		expect([pase.dias.length, pase.dias.filter((d) => d[1]).length]).toEqual([30, 10]);
		const cosas = todos.filter((x) => typeof x === 'string');
		expect(new Set(cosas).size).toBe(cosas.length);
		for (const x of cosas) expect(x).toMatch(/^(pinta|gente|espray|bocina|efecto|baile)-\d+$/);
		// Lo que regresa en monedas nunca paga el siguiente pase.
		expect(todos.reduce<number>((s, x) => s + (typeof x === 'number' ? x : 0), 0)).toBeLessThan(pase.precio);
	});
	it('el calendario entero se ve antes de pagar, y sin cuenta', async () => {
		const v = (await c.vista(null, 'pumzaka', llaves)).pase!;
		expect([v.dias, v.hoy, v.tiene, v.listos]).toEqual([pase.dias, 1, false, []]);
	});
	it('el día cambia a medianoche de Panamá, y antes de empezar no hay nada', async () => {
		dia(1, -1);
		expect([(await ver()).hoy, (await ver()).listos]).toEqual([0, []]);
		await expect(c.canjear('ana', 'pumzaka', 'pase-1', 500)).rejects.toThrow('no está abierto');
		dia(1, 0);
		expect((await ver()).hoy).toBe(1);
		dia(1, 23.9);
		expect((await ver()).hoy).toBe(1);
		dia(2, 0);
		expect((await ver()).hoy).toBe(2);
	});
	it('Fundador solo se entrega al titular del primer pase y queda en su cuenta', async () => {
		expect(pase.dias[0][0]).toBe('pinta-21');
		expect(m.cosas.some((x) => x.id === 'pinta-21')).toBe(false);
		await c.recoger('ana', 'pumzaka');
		expect(await mias()).not.toContain('pinta-21');
		await compra();
		await c.recoger('ana', 'pumzaka');
		expect((await mias()).filter((x) => x === 'pinta-21')).toHaveLength(1);
		expect((await ver('beto')).tiene).toBe(false);
		await devuelve('1');
		expect(await mias()).not.toContain('pinta-21');
	});

	it('sin pagar se recoge lo libre, una sola vez y sin perder los días que no entraste', async () => {
		dia(7);
		expect((await ver()).listos).toEqual(['l1', 'l4', 'l7']);
		await c.recoger('ana', 'pumzaka');
		await expect(c.recoger('ana', 'pumzaka')).rejects.toThrow('Ya recogiste');
		expect(new Set(await mias())).toEqual(new Set(['espray-8', 'gente-16']));
		expect(await saldo()).toBe(50);
		expect((await ver()).recogidos).toEqual(['l1', 'l4', 'l7']);
		expect(await c.saldo('beto')).toBe(0);
	});
	it('comprarlo tarde da también lo de los días que ya pasaron', async () => {
		dia(30);
		expect((await ver()).listos).toContain('l30');
		await compra();
		expect((await ver()).listos).toHaveLength(40);
		await Promise.allSettled([c.recoger('ana', 'pumzaka'), c.recoger('ana', 'pumzaka')]);
		const v = await ver();
		expect([v.listos, v.recogidos.length]).toEqual([[], 40]);
		expect(await saldo()).toBe(250);
	});
	it('un año después aún se compra y se recogen los premios una sola vez', async () => {
		dia(365);
		const v = await ver();
		expect([v.hasta, v.hoy, v.listos.length]).toEqual([0, 30, 10]);
		await compra();
		expect((await ver()).listos).toHaveLength(40);
		await c.recoger('ana', 'pumzaka');
		dia(730);
		const final = await ver();
		expect([final.tiene, final.recogidos.length, final.listos]).toEqual([true, 40, []]);
		await expect(c.recoger('ana', 'pumzaka')).rejects.toThrow('Ya recogiste');
	});
	it('al terminar ya no se vende, pero su dueño recoge todo lo suyo', async () => {
		c = new Caja(db, () => t, [{ ...conPase, tienda: { ...m, pases: [{ ...pase, permanente: false, desde: '2027-02-05' }] } }], cobros, moneda);
		dia(20);
		await compra();
		dia(31);
		await expect(c.canjear('beto', 'pumzaka', 'pase-1', 500)).rejects.toThrow('no está abierto');
		expect((await ver('beto')).listos).toEqual([]);
		expect((await ver()).listos).toHaveLength(40);
		dia(200);
		await c.recoger('ana', 'pumzaka');
		expect((await ver()).recogidos).toHaveLength(40);
	});
	it('una temporada nueva no esconde lo que quedó por recoger de la vieja', async () => {
		await compra();
		const otra = { ...conPase, tienda: { ...conPase.tienda!, pases: [{ ...pase, permanente: false, desde: '2027-02-05' }, { ...pase, id: 'pase-2', nombre: 'Otra', desde: '2027-04-01', dias: [['pinta-90']] as const }] } };
		c = new Caja(db, () => t, [otra], cobros, moneda);
		dia(56);
		expect([(await ver()).id, (await ver('beto')).id]).toEqual(['pase-1', 'pase-2']);
		await c.recoger('ana', 'pumzaka');
		expect((await ver()).id).toBe('pase-2');
	});
	it('se devuelve en siete días si no has recogido ningún premio pagado', async () => {
		await compra();
		await c.devolver('ana', 'pumzaka', 'pase-1');
		expect([await saldo(), await mias()]).toEqual([500, []]);
		await c.recoger('ana', 'pumzaka');
		await c.canjear('ana', 'pumzaka', 'pase-1', 500);
		// Lo libre no cuenta: ya era suyo.
		expect((await c.vista('ana', 'pumzaka', llaves)).cuenta!.cosas.find((x) => x.id === 'pase-1')!.devolverHasta).toBeGreaterThan(t);
		await c.recoger('ana', 'pumzaka');
		await expect(c.devolver('ana', 'pumzaka', 'pase-1')).rejects.toThrow('se queda contigo');
		await expect(c.devolver('ana', 'pumzaka', 'pinta-21')).rejects.toThrow('no se devuelve');
		expect((await c.vista('ana', 'pumzaka', llaves)).cuenta!.cosas.map((x) => x.devolverHasta)).toEqual([0, 0, 0]);
	});
	it('unas monedas del pase también bastan para que no se devuelva', async () => {
		c = new Caja(db, () => t, [{ ...conPase, tienda: { ...conPase.tienda!, pases: [{ ...pase, desde: '2027-02-05', dias: [[50]] }] } }], cobros, moneda);
		await compra();
		await c.recoger('ana', 'pumzaka');
		await expect(c.devolver('ana', 'pumzaka', 'pase-1')).rejects.toThrow('se queda contigo');
		expect(await saldo()).toBe(50);
	});
	it('si se devuelve el dinero, se van el pase y sus premios; lo libre se queda', async () => {
		dia(7);
		await compra();
		await c.recoger('ana', 'pumzaka');
		expect(await saldo()).toBe(100);
		await devuelve('1');
		expect(new Set(await mias())).toEqual(new Set(['espray-8', 'gente-16']));
		expect([await saldo(), (await ver()).tiene]).toEqual([50, false]);
		// Y si lo vuelve a comprar, los recoge otra vez.
		await paga('2');
		await c.canjear('ana', 'pumzaka', 'pase-1', 500);
		await c.recoger('ana', 'pumzaka');
		expect([await saldo(), (await ver()).recogidos.length]).toEqual([100, 10]);
	});
	it('las monedas del pase no salen como pagos, y al borrar la cuenta no queda rastro', async () => {
		dia(7);
		await c.recoger('ana', 'pumzaka');
		expect((await c.vista('ana', 'pumzaka', llaves)).cuenta!.pagos).toEqual([]);
		await c.borrar('ana');
		expect((await db.prepare('SELECT * FROM abonos').all()).results).toEqual([]);
	});
	it('el arte de un premio le llega a quien lo recogió', async () => {
		await compra();
		for (const x of ['pinta-21', 'pinta-22']) await db.prepare('INSERT INTO arte VALUES (?, ?, ?)').bind('pumzaka', x, `arte-${x}`).run();
		await c.recoger('ana', 'pumzaka');
		expect(await c.arte('ana', 'pumzaka')).toEqual({ 'pinta-21': 'arte-pinta-21' });
	});
});

describe('productos de Tebex de Pumzaka', () => {
	const aviso = (orden: string, baja = false) => c.aviso('tebex', { que: baja ? 'devuelta' : 'pagada', cuenta: 'ana', producto: '7931117', orden, centavos: 499, parte: 1 });
	beforeEach(() => {
		const pase = { ...m.pases![0], desde: '2000-01-01', directo: { ...m.pases![0].directo!, abierto: true } };
		c = new Caja(db, () => t, [{ ...pumzaka, tienda: { ...m, pases: [pase] } }], { tebex: cobros.ensayo });
	});
	it('respeta la fecha del aviso de Tebex aunque llegue en enero', async () => {
		t = Date.parse('2028-01-01T05:01:00Z');
		await c.aviso('tebex', { que: 'pagada', cuenta: 'ana', producto: '7931117', orden: 'fin', centavos: 499, fechaAviso: t - 61000 });
		await c.recoger('ana', 'pumzaka');
		expect(await mias()).toContain('pinta-21');
	});
	it('cada paquete acredita una vez la cantidad correcta', async () => {
		let suma = 0;
		for (const [producto, n] of [['7931086', 250], ['7931088', 500], ['7931091', 1000], ['7931093', 2500], ['7931097', 5500]] as const) {
			for (let i = 0; i < 2; i++) await c.aviso('tebex', { que: 'pagada', orden: producto, producto, cuenta: 'ana', centavos: 499 });
			expect(await c.saldo('ana')).toBe(suma += n);
		}
	});
	it('compra directa sin monedas, reintentos y reembolso de Fundador', async () => {
		expect(await c.pagar('ana', 'pumzaka', 'pase-1', llaves)).toBe('7931117?cuenta=ana');
		await aviso('x'); await aviso('x');
		expect(await c.saldo('ana')).toBe(0);
		await expect(c.pagar('ana', 'pumzaka', 'pase-1', llaves)).rejects.toThrow('Ya tienes');
		await c.recoger('ana', 'pumzaka');
		expect(await mias()).toContain('pinta-21');
		await aviso('x', true); await aviso('x');
		expect(await mias()).not.toContain('pinta-21');
		expect(await mias()).toContain('espray-8');
		expect(await mias()).not.toContain('pase-1');
	});
	it('un aviso invertido no elimina el pase canjeado con ninarios', async () => {
		await c.aviso('tebex', { que: 'pagada', orden: 'm', producto: '7931088', cuenta: 'ana', centavos: 499 });
		await c.canjear('ana', 'pumzaka', 'pase-1', 500);
		await aviso('y', true); await aviso('y');
		expect(await mias()).toContain('pase-1');
		expect(await c.saldo('ana')).toBe(0);
	});
});
