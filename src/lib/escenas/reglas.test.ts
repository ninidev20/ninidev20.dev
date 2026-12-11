import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { analizarCss, cssDe } from './reglas';

// Reglas de la spec (sección 10) para toda animación del sitio:
// - solo se animan transform y opacity;
// - toda animación vive dentro de @media (prefers-reduced-motion: no-preference);
// - lo atado al scroll vive además dentro de @supports (animation-timeline: …).

function archivos(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
		const ruta = join(dir, e.name);
		if (e.isDirectory()) return archivos(ruta);
		return /\.(svelte|css)$/.test(e.name) ? [ruta] : [];
	});
}

const hojas = archivos('src').map((ruta) => ({ ruta, css: cssDe(readFileSync(ruta, 'utf8'), ruta) }));

describe('analizarCss', () => {
	it('encuentra las propiedades de cada @keyframes', () => {
		const r = analizarCss('@keyframes a { from { opacity: 0; transform: none } to { opacity: 1 } }');
		expect(r.keyframes).toEqual([{ nombre: 'a', propiedades: ['opacity', 'transform'] }]);
	});

	it('anota las reglas @ que envuelven cada animación', () => {
		const r = analizarCss(
			'.x { color: red } @media (prefers-reduced-motion: no-preference) { @supports (animation-timeline: view()) { .y { animation: a 1s; animation-timeline: --e } } }'
		);
		expect(r.animaciones).toEqual([
			{
				propiedad: 'animation',
				contexto: ['@media (prefers-reduced-motion: no-preference)', '@supports (animation-timeline: view())']
			},
			{
				propiedad: 'animation-timeline',
				contexto: ['@media (prefers-reduced-motion: no-preference)', '@supports (animation-timeline: view())']
			}
		]);
	});

	it('ignora comentarios y textos entre comillas', () => {
		const r = analizarCss('/* animation: x */ .a { content: "animation: y"; }');
		expect(r.animaciones).toEqual([]);
	});
});

describe('animaciones del sitio', () => {
	it('solo animan transform y opacity', () => {
		for (const { ruta, css } of hojas) {
			for (const k of analizarCss(css).keyframes) {
				for (const p of k.propiedades) {
					expect(['transform', 'opacity'], `${ruta} @keyframes ${k.nombre}`).toContain(p);
				}
			}
		}
	});

	it('se apagan con movimiento reducido', () => {
		for (const { ruta, css } of hojas) {
			for (const a of analizarCss(css).animaciones) {
				expect(a.contexto, `${ruta}: ${a.propiedad}`).toContain(
					'@media (prefers-reduced-motion: no-preference)'
				);
			}
		}
	});

	it('atan al scroll solo donde el navegador lo soporta', () => {
		for (const { ruta, css } of hojas) {
			for (const a of analizarCss(css).animaciones) {
				if (!/timeline|animation-range/.test(a.propiedad)) continue;
				expect(
					a.contexto.some((c) => c.startsWith('@supports') && c.includes('timeline')),
					`${ruta}: ${a.propiedad}`
				).toBe(true);
			}
		}
		expect(hojas.length).toBeGreaterThan(0);
	});
});
