/**
 * Lector mínimo de Markdown con metadatos al inicio (`---` … `---`).
 * Solo admite líneas `clave: valor`, que es todo lo que usa el contenido del sitio.
 */
export interface ArchivoMarkdown {
	datos: Record<string, string>;
	cuerpo: string;
}

const BLOQUE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

export function leerFrontmatter(texto: string): ArchivoMarkdown {
	const encontrado = BLOQUE.exec(texto);
	if (!encontrado) {
		throw new Error('El archivo no empieza con un bloque de metadatos (---).');
	}

	const datos: Record<string, string> = {};
	for (const linea of encontrado[1].split(/\r?\n/)) {
		if (!linea.trim()) continue;
		const corte = linea.indexOf(':');
		if (corte === -1) throw new Error(`Línea de metadatos inválida: «${linea}»`);
		const clave = linea.slice(0, corte).trim();
		const valor = linea
			.slice(corte + 1)
			.trim()
			.replace(/^(["'])(.*)\1$/, '$2');
		datos[clave] = valor;
	}

	return { datos, cuerpo: encontrado[2].trim() };
}

/** Nombre del archivo sin carpeta ni extensión: «/a/b/mi-entrada.md» → «mi-entrada». */
export function slugDe(ruta: string): string {
	return ruta.split('/').pop()!.replace(/\.md$/, '');
}
