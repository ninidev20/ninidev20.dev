/** Enlaces oficiales de NiniDev20 (spec, sección 8). */

/** Dirección pública: las URL de SEO y de vista previa deben ser absolutas. */
export const origen = 'https://ninidev20.dev';

/** A dónde se escribe por una compra, un reembolso o cualquier cosa. */
export const correo = 'hola@ninidev20.dev';

export const discord = 'https://discord.gg/rSGZqsykDk';

export const repo = 'https://github.com/ninidev20/ninidev20.dev';

export interface Red {
	nombre: string;
	url: string;
}

export const redes: Red[] = [
	{ nombre: 'GitHub', url: 'https://github.com/ninidev20' },
	{ nombre: 'YouTube', url: 'https://www.youtube.com/@NiniDev20' },
	{ nombre: 'Twitch', url: 'https://www.twitch.tv/ninidev20' },
	{ nombre: 'Instagram', url: 'https://www.instagram.com/ninidev20/' },
	{ nombre: 'TikTok', url: 'https://www.tiktok.com/@ninidev20' },
	{ nombre: 'X', url: 'https://x.com/ninidev20' },
	{ nombre: 'Reddit', url: 'https://www.reddit.com/user/NiniDev20/' },
	{ nombre: 'LinkedIn', url: 'https://www.linkedin.com/in/ninidev20/' }
];

/** Páginas que viven con barra final (`trailingSlash: 'always'`), como /recreo/ y /essia/. */
export const conBarraFinal = ['/recreo', '/essia'];

/**
 * Rutas de las páginas a partir de los archivos `+page.svelte`.
 * Las rutas con parámetros (`[slug]`) y los grupos se ignoran: esas páginas se agregan aparte.
 */
export function rutasDePaginas(archivos: string[]): string[] {
	return archivos
		.map((a) =>
			a
				.replace(/^.*\/routes/, '')
				.replace(/\/\+page\.svelte$/, '')
				.replace(/\/\([^)]+\)/g, '')
		)
		.filter((r) => !r.includes('['))
		.map((r) => r || '/')
		.map((r) => (conBarraFinal.includes(r) ? `${r}/` : r))
		.sort();
}

/** Páginas que no se anuncian a los buscadores. */
export const sinAnunciar = ['/numeros', '/reportes', '/amigos/panel', '/cuenta/pagar'];

/** XML del sitemap para una lista de rutas. */
export function sitemapXml(rutas: string[]): string {
	const urls = rutas.map((r) => `\t<url><loc>${origen}${r}</loc></url>`).join('\n');
	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
