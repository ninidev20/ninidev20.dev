import { marked } from 'marked';
import { leerFrontmatter, slugDe } from './contenido';

/**
 * Bitácora de NiniDev20. Cada entrada es un archivo en `src/content/bitacora/`:
 * publicar es hacer un commit. El nombre del archivo es su dirección (slug).
 */
export interface Entrada {
	slug: string;
	titulo: string;
	fecha: string;
	resumen: string;
	html: string;
}

export function aEntrada(ruta: string, texto: string): Entrada {
	const { datos, cuerpo } = leerFrontmatter(texto);
	const slug = slugDe(ruta);

	for (const campo of ['titulo', 'fecha', 'resumen']) {
		if (!datos[campo]) throw new Error(`A la entrada «${slug}» le falta «${campo}».`);
	}
	if (!/^\d{4}-\d{2}-\d{2}$/.test(datos.fecha) || isNaN(Date.parse(datos.fecha))) {
		throw new Error(`La fecha de «${slug}» debe ser AAAA-MM-DD: «${datos.fecha}».`);
	}

	return {
		slug,
		titulo: datos.titulo,
		fecha: datos.fecha,
		resumen: datos.resumen,
		html: marked.parse(cuerpo, { async: false })
	};
}

const archivos = import.meta.glob('/src/content/bitacora/*.md', {
	query: '?raw',
	import: 'default',
	eager: true
}) as Record<string, string>;

export const entradas: Entrada[] = Object.entries(archivos)
	.map(([ruta, texto]) => aEntrada(ruta, texto))
	.sort((a, b) => b.fecha.localeCompare(a.fecha) || a.titulo.localeCompare(b.titulo, 'es'));

export function fechaLarga(fecha: string): string {
	return new Date(`${fecha}T12:00:00Z`).toLocaleDateString('es', {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC'
	});
}

const xml = (s: string) =>
	s
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&apos;');

/** Feed RSS 2.0 de la bitácora. */
export function rss(lista: Entrada[], origen: string): string {
	const items = lista
		.map((e) => {
			const url = `${origen}/bitacora/${e.slug}`;
			return [
				'<item>',
				`<title>${xml(e.titulo)}</title>`,
				`<link>${url}</link>`,
				`<guid isPermaLink="true">${url}</guid>`,
				`<pubDate>${new Date(`${e.fecha}T12:00:00Z`).toUTCString()}</pubDate>`,
				`<description>${xml(e.resumen)}</description>`,
				'</item>'
			].join('');
		})
		.join('\n');

	return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>Bitácora de NiniDev20</title>
<link>${origen}/bitacora</link>
<atom:link href="${origen}/bitacora/rss.xml" rel="self" type="application/rss+xml"/>
<description>Avances, decisiones y aprendizajes del laboratorio open source NiniDev20.</description>
<language>es</language>
${items}
</channel>
</rss>
`;
}
