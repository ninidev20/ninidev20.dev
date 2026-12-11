import { describe, expect, it } from 'vitest';
import { duracionTecleo, teclear } from './tecleo';

describe('teclear', () => {
	it('separa el texto en caracteres, en orden', () => {
		const teclas = teclear('nini.wake()');
		expect(teclas.map((t) => t.caracter).join('')).toBe('nini.wake()');
	});

	it('da a cada tecla un retraso creciente según el paso', () => {
		const teclas = teclear('abc', { inicioMs: 300, pasoMs: 60 });
		expect(teclas.map((t) => t.retrasoMs)).toEqual([300, 360, 420]);
	});

	it('usa 0 ms de inicio y 55 ms de paso por defecto', () => {
		expect(teclear('ab').map((t) => t.retrasoMs)).toEqual([0, 55]);
	});

	it('devuelve una lista vacía para un texto vacío', () => {
		expect(teclear('')).toEqual([]);
	});
});

describe('duracionTecleo', () => {
	it('termina un paso después de la última tecla', () => {
		expect(duracionTecleo('abc', { inicioMs: 300, pasoMs: 60 })).toBe(480);
	});

	it('vale el inicio para un texto vacío', () => {
		expect(duracionTecleo('', { inicioMs: 300 })).toBe(300);
	});
});
