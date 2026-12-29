import { describe, expect, it } from 'vitest';
import { cumple, limpiar, prohibido } from './texto';

describe('lo que se escribe', () => {
	it('se limpia sin tocar tildes ni emojis', () => {
		expect(limpiar('  ¡Qué   más!\n\n\n ¿jugamos? 👨‍👩‍👧 ')).toBe('¡Qué más!\n¿jugamos? 👨‍👩‍👧');
		expect(limpiar('ho\u202ela\u200b\u0000')).toBe('hola');
		expect(limpiar(5)).toBe('');
	});
	it('no deja pasar enlaces, correos ni teléfonos', () => {
		for (const x of ['mira https://x.y', 'entra a discord.gg/abc', 'www.algo', 'jueguito.com', 't.me/alguien', 'ana@correo.com', '6123-4567', '+507 6123 4567', '6 1 2 3 4 5 6 7']) expect(prohibido(x), x).toBeTruthy();
	});
	it('deja pasar lo de todos los días', () => {
		for (const x of ['hola.es tarde ya', 'dale, 7:30 p. m.', 'hice 1500000 puntos', '@tito_pixel ven', 'gané 3-2...', 'v0.13.1 salió', 'ok.gracias', '10/12/2026']) expect(prohibido(x), x).toBeNull();
	});
	it('los trece se cuentan con mes y año, sin adelantarse', () => {
		const hoy = new Date(2026, 11, 29);
		expect(cumple(11, 2013, hoy)).toBe(true);
		expect(cumple(12, 2013, hoy)).toBe(false);
		expect(cumple(1, 2014, hoy)).toBe(false);
		expect(cumple(6, 1995, hoy)).toBe(true);
	});
});
