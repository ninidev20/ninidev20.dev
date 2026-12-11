import { describe, expect, it } from 'vitest';
import { LIENZO, NODOS, aristas, conectada } from './red';

describe('aristas', () => {
	it('une cada punto con sus vecinos más cercanos, sin repetir', () => {
		const puntos = [
			{ x: 0, y: 0 },
			{ x: 10, y: 0 },
			{ x: 100, y: 0 },
			{ x: 110, y: 0 }
		];
		expect(aristas(puntos, 1)).toEqual([
			[0, 1],
			[2, 3]
		]);
	});

	it('devuelve pares ordenados y únicos', () => {
		const pares = aristas(NODOS);
		for (const [a, b] of pares) expect(a).toBeLessThan(b);
		expect(new Set(pares.map((p) => p.join('-'))).size).toBe(pares.length);
	});
});

describe('conectada', () => {
	it('distingue una red unida de dos islas', () => {
		expect(
			conectada(3, [
				[0, 1],
				[1, 2]
			])
		).toBe(true);
		expect(
			conectada(4, [
				[0, 1],
				[2, 3]
			])
		).toBe(false);
	});
});

describe('la red de la escena 4', () => {
	it('forma una sola comunidad: nadie se queda fuera', () => {
		expect(conectada(NODOS.length, aristas(NODOS))).toBe(true);
	});

	it('cabe en el lienzo', () => {
		for (const n of NODOS) {
			expect(n.x).toBeGreaterThanOrEqual(16);
			expect(n.x).toBeLessThanOrEqual(LIENZO.ancho - 16);
			expect(n.y).toBeGreaterThanOrEqual(16);
			expect(n.y).toBeLessThanOrEqual(LIENZO.alto - 16);
		}
	});

	it('empieza con los píxeles sueltos, lejos de su sitio', () => {
		for (const n of NODOS) expect(Math.hypot(n.dx, n.dy)).toBeGreaterThanOrEqual(60);
	});
});
