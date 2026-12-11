import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CAPAS_NINI, niniDecorativa } from './nini';

const original = readFileSync('static/brand/nini.svg', 'utf8');

describe('niniDecorativa', () => {
	const svg = niniDecorativa(original);

	it('marca el SVG como decorativo para lectores de pantalla', () => {
		expect(svg).toMatch(/^<svg [^>]*aria-hidden="true"/);
		expect(svg).toMatch(/^<svg [^>]*focusable="false"/);
		expect(svg).not.toContain('role="img"');
		expect(svg).not.toContain('aria-labelledby');
		expect(svg).not.toContain('<title');
	});

	it('conserva todas las capas animables de Nini', () => {
		for (const capa of CAPAS_NINI) {
			expect(svg).toContain(`id="${capa}"`);
		}
	});

	it('no deja comentarios ni texto antes del <svg>', () => {
		expect(svg.startsWith('<svg ')).toBe(true);
		expect(svg).not.toContain('<!--');
	});

	it('falla si el archivo ya no trae una capa que la escena anima', () => {
		expect(() => niniDecorativa(original.replace('id="nini-ojo-izq"', 'id="otro"'))).toThrow(
			/nini-ojo-izq/
		);
	});
});
