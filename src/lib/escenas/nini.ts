/** Capas de `static/brand/nini.svg` que animan las escenas (ver docs/nini-svg/README.md). */
export const CAPAS_NINI = [
	'nini-fondo',
	'nini-anillo-atras',
	'nini-cresta',
	'nini-casco',
	'nini-auricular',
	'nini-visor',
	'nini-ojo-izq',
	'nini-ojo-der',
	'nini-anillo-frente',
	'nini-destello',
	'nini-pixeles'
] as const;

/**
 * Prepara el SVG de Nini para incrustarlo en una escena: lo vuelve decorativo
 * (el texto de la escena ya dice lo que hace falta) y quita el comentario y el título.
 * Falla en el build si al archivo le falta una capa que las escenas animan.
 */
export function niniDecorativa(svg: string): string {
	for (const capa of CAPAS_NINI) {
		if (!svg.includes(`id="${capa}"`)) {
			throw new Error(`static/brand/nini.svg ya no tiene la capa ${capa}`);
		}
	}
	return svg
		.slice(svg.indexOf('<svg '))
		.replace(/<!--[\s\S]*?-->\s*/g, '')
		.replace(/<title[^>]*>[\s\S]*?<\/title>\s*/, '')
		.replace(/<svg ([^>]*)>/, (_, atributos: string) => {
			const limpios = atributos
				.replace(/\s*role="[^"]*"/, '')
				.replace(/\s*aria-labelledby="[^"]*"/, '');
			return `<svg aria-hidden="true" focusable="false" ${limpios.trim()}>`;
		})
		.trim();
}
