import { existsSync, statSync } from 'node:fs';
import { render } from 'svelte/server';
import { describe, expect, it, vi } from 'vitest';
import Essia from '../../routes/essia/+page.svelte';
import Recreo from '../../routes/recreo/+page.svelte';

vi.mock('$app/state', () => ({ page: { url: new URL('https://ninidev20.dev/recreo/') } }));

const paginas = { recreo: render(Recreo).body, essia: render(Essia).body };
const escenas = { recreo: ['recreo-campana', 'recreo-heliara', 'recreo-noctara'], essia: ['essia-taller', 'essia-zorro', 'essia-infinito'] };

describe('cabeceras de Recreo y ESSIA', () => {
	it('en el HTML va solo el dibujo de la primera escena, y de prisa', () => {
		for (const [k, body] of Object.entries(paginas)) {
			const [primera, ...otras] = escenas[k as keyof typeof escenas];
			expect(body).toMatch(new RegExp(`<img src="/anime/${primera}-movil.webp"[^>]*fetchpriority="high"`));
			for (const o of otras) expect(body, o).not.toContain(`/anime/${o}`);
		}
	});

	it('cada escena tiene sus archivos, y en el teléfono pesan poco', () => {
		for (const e of Object.values(escenas).flat()) {
			for (const t of ['1400', '1672', 'movil']) for (const f of ['avif', 'webp']) expect(existsSync(`static/anime/${e}-${t}.${f}`), `${e}-${t}.${f}`).toBe(true);
			expect(statSync(`static/anime/${e}-movil.avif`).size, e).toBeLessThan(80_000);
		}
	});

	it('un solo título principal, y las escenas que no se ven no atrapan el teclado', () => {
		for (const body of Object.values(paginas)) {
			expect(body.match(/<h1/g)).toHaveLength(1);
			expect(body.match(/ inert/g)!.length).toBeGreaterThanOrEqual(2);
		}
	});
});
