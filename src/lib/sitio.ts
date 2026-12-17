/** Enlaces oficiales de NiniDev20 (spec, sección 8). */

/** Dirección pública: las URL de SEO y de vista previa deben ser absolutas. */
export const origen = 'https://ninidev20.dev';

export const discord = 'https://discord.gg/rSGZqsykDk';

export const repo = 'https://github.com/ninidev20/ninidev20.dev';

export interface Seccion {
	href: string;
	texto: string;
	/** Las secciones de proyectos las sirve el Worker de cada proyecto, no esta web. */
	proyecto?: boolean;
}

/**
 * Menú principal. ESSIA y Eidos viven en ninidev20.dev/essia y /eidos (decisión de
 * Ricardo, 2026-12-16): cada uno se sirve desde su propio repo y Worker.
 */
export const secciones: Seccion[] = [
	{ href: '/proyectos', texto: 'Proyectos' },
	{ href: '/essia/', texto: 'ESSIA', proyecto: true },
	{ href: '/eidos/', texto: 'Eidos', proyecto: true },
	{ href: '/crea-con-nosotros', texto: 'Crea con nosotros' },
	{ href: '/acerca', texto: 'Acerca de' }
];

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
		.sort();
}

/** XML del sitemap para una lista de rutas. */
export function sitemapXml(rutas: string[]): string {
	const urls = rutas.map((r) => `\t<url><loc>${origen}${r}</loc></url>`).join('\n');
	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
