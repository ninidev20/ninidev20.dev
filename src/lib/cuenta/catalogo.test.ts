import { describe, expect, it } from 'vitest';
import { beneficioDe, catalogo, seVende, volverA } from './catalogo';

const va = (q: string) => volverA(new URLSearchParams(q))?.jugar;

describe('volver al juego después de entrar', () => {
	it('cada juego del catálogo vuelve a su dirección, siempre dentro del sitio', () => {
		for (const j of catalogo) {
			expect(va(`volver=${j.id}`)).toBe(j.jugar);
			expect(new URL(j.jugar, 'https://ninidev20.dev').origin).toBe('https://ninidev20.dev');
			expect(j.jugar).toMatch(/^\/[a-z]/);
		}
	});
	it('no acepta direcciones, ni de afuera ni de aquí', () => {
		for (const x of ['', 'https://malo.example', '//malo.example', '/\\malo.example', 'javascript:alert(1)', '/zadkira/', 'zadkira/../..', 'Zadkira', 'constructor']) expect(va(`volver=${encodeURIComponent(x)}`)).toBeUndefined();
		expect(va('')).toBeUndefined();
	});
	it('si vino a comprar o vuelve de pagar, eso va primero', () => {
		expect(va('volver=noctara&comprar=noctara')).toBeUndefined();
		expect(va('volver=noctara&gracias=noctara')).toBeUndefined();
	});
});

describe('lo que se vende', () => {
	const con = catalogo.filter((j) => j.venta);
	it('los cuatro juegos completos cuestan lo mismo y se venden con Tebex', () => {
		expect(con.map((j) => j.id)).toEqual(['noctara', 'heliara', 'zadkira', 'villamona']);
		for (const j of con) expect([j.venta!.precio, !!j.venta!.pronto, j.venta!.cobra], j.id).toEqual(['4.99 USD', false, 'tebex']);
	});
	it('un juego sin número de paquete no se ofrece, y con él sí', () => {
		for (const j of con) {
			const { cobra, cobro } = j.venta!, poner = (n: string) => ({ ...j, venta: { ...j.venta!, cobro: { ...cobro, [cobra]: { pago: n, producto: n } } } });
			expect([seVende(poner('')), seVende(poner('77'))], j.id).toEqual([false, true]);
		}
	});
	it('ningún paquete se repite entre juegos', () => {
		const numeros = con.map((j) => j.venta!.cobro.tebex.producto).filter(Boolean);
		expect(new Set(numeros).size).toBe(numeros.length);
	});
	it('solo Noctara tiene claves de Polar', () => {
		expect(con.filter((j) => beneficioDe(j)).map((j) => j.id)).toEqual(['noctara']);
	});
});
