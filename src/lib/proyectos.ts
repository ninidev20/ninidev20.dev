import { leerFrontmatter, slugDe } from './contenido';
import { vienePronto } from './juegos';

/**
 * Proyectos de NiniDev20. Regla de la spec: un proyecto aparece aquí el día
 * que su repo es público, por eso `repo` es obligatorio. Añadir uno es crear
 * un archivo en `src/content/proyectos/`.
 */
export const ESTADOS = ['En obra', 'Experimento', 'Activo', 'Próximamente', 'Pausado', 'Archivado'] as const;
export type Estado = (typeof ESTADOS)[number];

export interface Proyecto {
	slug: string;
	titulo: string;
	resumen: string;
	estado: Estado;
	repo: string;
	demo: string | undefined;
	orden: number;
}

export function aProyecto(ruta: string, texto: string): Proyecto {
	const { datos } = leerFrontmatter(texto);
	const slug = slugDe(ruta);

	for (const campo of ['titulo', 'resumen', 'estado', 'repo']) {
		if (!datos[campo]) throw new Error(`Al proyecto «${slug}» le falta «${campo}».`);
	}
	if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(datos.repo)) {
		throw new Error(`El repo de «${slug}» debe ser una URL pública de GitHub.`);
	}
	if (!ESTADOS.includes(datos.estado as Estado)) {
		throw new Error(`El estado de «${slug}» no existe: «${datos.estado}».`);
	}

	return {
		slug,
		titulo: datos.titulo,
		resumen: datos.resumen,
		estado: datos.estado as Estado,
		repo: datos.repo,
		demo: datos.demo || undefined,
		orden: Number(datos.orden ?? 100)
	};
}

const archivos = import.meta.glob('/src/content/proyectos/*.md', {
	query: '?raw',
	import: 'default',
	eager: true
}) as Record<string, string>;

export const proyectos: Proyecto[] = Object.entries(archivos)
	.map(([ruta, texto]) => aProyecto(ruta, texto))
	// Un juego en «Próximamente» (juegos.ts) lo dice aquí también, y no se enlaza en vivo.
	.map((p): Proyecto => (vienePronto(p.slug) ? { ...p, estado: 'Próximamente', demo: undefined } : p))
	.sort((a, b) => a.orden - b.orden || a.titulo.localeCompare(b.titulo, 'es'));
