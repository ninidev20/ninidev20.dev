import { describe, expect, it } from 'vitest';
import { aEntrada, entradas, rss } from './bitacora';

const md = (fecha = '2026-12-08', extra = '') =>
	`---\ntitulo: Hola & adiós\nfecha: ${fecha}\nresumen: Un <resumen>.\n${extra}---\n\nTexto con **negrita**.\n`;

describe('aEntrada', () => {
	it('convierte el archivo en una entrada con HTML', () => {
		const e = aEntrada('/src/content/bitacora/hola.md', md());
		expect(e.slug).toBe('hola');
		expect(e.titulo).toBe('Hola & adiós');
		expect(e.fecha).toBe('2026-12-08');
		expect(e.html).toContain('<strong>negrita</strong>');
	});

	it('exige una fecha válida AAAA-MM-DD', () => {
		expect(() => aEntrada('/x.md', md('8 de dic'))).toThrow(/fecha/);
	});

	it('exige título y resumen', () => {
		expect(() => aEntrada('/x.md', '---\nfecha: 2026-12-08\n---\nx')).toThrow(/titulo/);
	});
});

describe('rss', () => {
	const lista = [
		aEntrada('/b.md', md('2026-12-09')),
		aEntrada('/a.md', md('2026-12-08'))
	];
	const xml = rss(lista, 'https://ninidev20.dev');

	it('es un feed RSS 2.0 con un item por entrada', () => {
		expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
		expect(xml).toContain('<rss version="2.0"');
		expect(xml.match(/<item>/g)).toHaveLength(2);
	});

	it('escapa los caracteres especiales de XML', () => {
		expect(xml).toContain('Hola &amp; adiós');
		expect(xml).toContain('Un &lt;resumen&gt;.');
		expect(xml).not.toContain('Un <resumen>');
	});

	it('usa enlaces absolutos y guid estable por entrada', () => {
		expect(xml).toContain('<link>https://ninidev20.dev/bitacora/b</link>');
		expect(xml).toContain('<guid isPermaLink="true">https://ninidev20.dev/bitacora/b</guid>');
	});
});

describe('entradas del sitio', () => {
	it('van de la más nueva a la más vieja', () => {
		const fechas = entradas.map((e) => e.fecha);
		expect([...fechas].sort().reverse()).toEqual(fechas);
	});

	it('arranca con las tres entradas de lanzamiento', () => {
		expect(entradas.map((e) => e.slug).sort()).toEqual([
			'abrimos-el-discord',
			'construyendo-esta-web',
			'nace-ninidev20'
		]);
	});
});
