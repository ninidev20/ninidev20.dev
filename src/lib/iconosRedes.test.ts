import { describe, expect, it } from 'vitest';
import { iconosRedes } from './iconosRedes';
import { redes } from './sitio';
import layout from '../routes/+layout.svelte?raw';

describe('redes del pie como íconos', () => {
	it('cada red tiene su ícono en línea', () => {
		for (const r of redes) {
			expect(iconosRedes[r.nombre], r.nombre).toMatch(/^M[\d.\s-]/);
		}
	});

	it('cada ícono conserva el nombre de la red para lectores de pantalla', () => {
		const redesHtml = layout.match(/<ul class="redes">[\s\S]*?<\/ul>/)?.[0] ?? '';
		expect(redesHtml).toContain('aria-label={red.nombre}');
		expect(redesHtml).toMatch(/<svg[^>]*aria-hidden="true"/);
		expect(redesHtml).not.toContain('<img');
	});
});
