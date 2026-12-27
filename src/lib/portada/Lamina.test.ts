import { existsSync, statSync } from 'node:fs';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Bienvenida from './Bienvenida.svelte';
import Comunidad from './Comunidad.svelte';
import Herramientas from './Herramientas.svelte';

const laminas = {
	cielo: render(Bienvenida).body,
	taller: render(Herramientas).body,
	fogata: render(Comunidad).body
};

describe('láminas de Arais', () => {
	it('cada una pide solo archivos que existen, en AVIF y WebP', () => {
		for (const [imagen, body] of Object.entries(laminas)) {
			const rutas = new Set(body.match(/\/anime\/[\w-]+\.(?:avif|webp)/g));
			expect(rutas.size, imagen).toBe(6);
			for (const r of rutas) {
				expect(r).toContain(imagen);
				expect(existsSync(`static${r}`), r).toBe(true);
			}
		}
	});

	it('solo la bienvenida se pide de entrada, y en el teléfono pesa poco', () => {
		expect(laminas.cielo).toMatch(/<img [^>]*loading="eager"[^>]*fetchpriority="high"/);
		for (const body of [laminas.taller, laminas.fogata])
			expect(body).toMatch(/<img [^>]*loading="lazy"/);
		expect(statSync('static/anime/cielo-movil.avif').size).toBeLessThan(60_000);
	});
});
