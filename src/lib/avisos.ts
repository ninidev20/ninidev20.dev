/**
 * Avisos de la bitácora en Discord (spec, sección 9).
 * El cron del Worker lee el RSS ya publicado, calcula qué entradas faltan por
 * anunciar y las manda al webhook. Lo ya enviado se recuerda en KV.
 */
export interface EntradaFeed {
	guid: string;
	titulo: string;
	enlace: string;
	resumen: string;
}

const desescapar = (s: string) =>
	s
		.replaceAll('&lt;', '<')
		.replaceAll('&gt;', '>')
		.replaceAll('&quot;', '"')
		.replaceAll('&apos;', "'")
		.replaceAll('&amp;', '&');

const etiqueta = (item: string, nombre: string) => {
	const m = new RegExp(`<${nombre}[^>]*>([\\s\\S]*?)</${nombre}>`).exec(item);
	return m ? desescapar(m[1].trim()) : '';
};

/** Lee el feed RSS que genera el propio sitio (más nueva primero). */
export function leerFeed(xml: string): EntradaFeed[] {
	return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => ({
		guid: etiqueta(item, 'guid') || etiqueta(item, 'link'),
		titulo: etiqueta(item, 'title'),
		enlace: etiqueta(item, 'link'),
		resumen: etiqueta(item, 'description')
	}));
}

/**
 * Decide qué publicar. Con `enviadas === null` (primera ejecución) no publica nada
 * y marca todo como enviado, para no inundar el canal con entradas antiguas.
 */
export function pendientes(
	entradas: EntradaFeed[],
	enviadas: string[] | null
): { publicar: EntradaFeed[]; enviadas: string[] } {
	const todas = entradas.map((e) => e.guid);
	if (enviadas === null) return { publicar: [], enviadas: todas };

	const ya = new Set(enviadas);
	const publicar = entradas.filter((e) => !ya.has(e.guid)).reverse();
	return { publicar, enviadas };
}

/** Mensaje para el webhook de Discord. Nunca menciona a nadie. */
export function mensajeDiscord(e: EntradaFeed) {
	return {
		username: 'Nini',
		allowed_mentions: { parse: [] as string[] },
		content: 'Nueva entrada en la bitácora 📓',
		embeds: [
			{
				title: e.titulo,
				url: e.enlace,
				description: e.resumen,
				color: 0x8b5cf6
			}
		]
	};
}
