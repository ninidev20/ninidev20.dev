import { rutasDePaginas, sinAnunciar, sitemapXml } from '#lib/sitio.ts';

// Se genera en el build con todas las páginas que existan en src/routes.
export const prerender = true;

const paginas = Object.keys(import.meta.glob('/src/routes/**/+page.svelte'));

export function GET() {
	return new Response(sitemapXml(rutasDePaginas(paginas).filter((r) => !sinAnunciar.includes(r))), {
		headers: { 'content-type': 'application/xml; charset=utf-8' }
	});
}
