import { describe, expect, it } from 'vitest';
import { rutasDePaginas, sitemapXml } from './sitio';

describe('sitemap', () => {
	it('convierte los archivos de páginas en rutas y salta las que tienen parámetros', () => {
		expect(
			rutasDePaginas([
				'/src/routes/+page.svelte',
				'/src/routes/acerca/+page.svelte',
				'/src/routes/(grupo)/proyectos/+page.svelte',
				'/src/routes/bitacora/[slug]/+page.svelte',
				'/src/routes/recreo/+page.svelte'
			])
		).toEqual(['/', '/acerca', '/proyectos', '/recreo/']);
	});

	it('genera URL absolutas en https dentro de un urlset', () => {
		const xml = sitemapXml(['/', '/acerca']);
		expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
		expect(xml).toContain('<loc>https://ninidev20.dev/</loc>');
		expect(xml).toContain('<loc>https://ninidev20.dev/acerca</loc>');
	});
});
