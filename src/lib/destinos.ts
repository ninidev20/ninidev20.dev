/**
 * Una sola fuente de destinos para la portada, la barra y /recreo/.
 *
 * Regla del rediseño (paquete de Arais, 2026-12-16): solo se enlazan rutas que
 * responden hoy. Cuando una ruta nueva esté lista, se
 * cambia aquí y en ningún otro lugar.
 *
 * `externo: true` marca lo que sirve otro Worker aunque viva en ninidev20.dev
 * (ESSIA, Eidos, Myria): se abre con una carga completa y el prerender no lo sigue.
 */
import { discord } from './sitio';

export interface Destino {
	href: string;
	externo?: boolean;
}

const tabla = {
	inicio: { href: '/' },
	cuenta: { href: '/cuenta' },
	amigos: { href: '/amigos' },
	herramientas: { href: '/essia/' },
	// La tienda de juegos se llama Recreo.
	juegos: { href: '/recreo/' },
	comunidad: { href: '/#comunidad' },
	colaborar: { href: '/crea-con-nosotros' },
	acerca: { href: '/acerca' },
	proyectos: { href: '/proyectos' },
	terminos: { href: '/terminos' },
	privacidad: { href: '/privacidad' },
	discord: { href: discord, externo: true },
	github: { href: 'https://github.com/ninidev20', externo: true },
	eidos: { href: '/eidos/', externo: true },
	// Kinetra responde en ninidev20.dev/kinetra/ (PR #20 de ninidev20/essia-kinetra).
	kinetra: { href: '/kinetra/', externo: true },
	// Myria ya responde en ninidev20.dev/myria/ (PR #42 de ninidev20/myria).
	myria: { href: '/myria/', externo: true },
	// Prototipo del arco 01 (Ricardo pidió sumar Aevora a la portada el 2026-12-26).
	aevora: { href: '/aevora/', externo: true },
	noctara: { href: '/noctara/', externo: true },
	pumzaka: { href: '/pumzaka/', externo: true },
	// Los tres se comprobaron en vivo el 2026-12-28.
	heliara: { href: '/heliara/', externo: true },
	zadkira: { href: '/zadkira/', externo: true },
	villamona: { href: '/villamona/', externo: true },
	myriaCatalogo: { href: '/myria/explorar', externo: true },
	myriaMundos: { href: '/myria/mundos', externo: true },
	myriaPartida: { href: '/myria/partida', externo: true }
} satisfies Record<string, Destino>;

export const destinos: { readonly [K in keyof typeof tabla]: Destino } = tabla;

/** Barra global: intenciones, no productos. GitHub va aparte como salida secundaria. */
export const barra: ({ texto: string; /** Aclaración pequeña junto al nombre. */ nota?: string } & Destino)[] = [
	{ texto: 'Recreo', nota: 'juegos', ...destinos.juegos },
	{ texto: 'ESSIA', nota: 'herramientas', ...destinos.herramientas },
	{ texto: 'Comunidad', ...destinos.comunidad },
	{ texto: 'Amigos', ...destinos.amigos },
	{ texto: 'Tu cuenta', ...destinos.cuenta }
];

export const CATEGORIAS = ['creatividad', 'estrategia', 'carreras'] as const;
export type Categoria = (typeof CATEGORIAS)[number];

export const nombreCategoria: Record<Categoria, string> = {
	creatividad: 'Creatividad',
	estrategia: 'Estrategia',
	carreras: 'Carreras'
};

export interface Experiencia {
	id: string;
	nombre: string;
	categoria: Categoria;
	etiqueta: string;
	resumen: string;
	/** Foto de la partida real. */
	ilustracion: string;
	/** Abre la partida real de esa experiencia en Myria. */
	accion: { texto: string } & Destino;
}

/** Enlace directo a la partida de una experiencia: /myria/partida?j=<id>. */
function jugar(id: string): Experiencia['accion'] {
	return { texto: 'Jugar', href: `${destinos.myriaPartida.href}?j=${id}`, externo: true };
}

/**
 * Partidas que viven dentro de Myria. Los juegos completos están en juegos.ts.
 */
export const experiencias: Experiencia[] = [
	{
		id: 'construye',
		nombre: 'Construye en 3 minutos',
		categoria: 'creatividad',
		etiqueta: 'Creatividad',
		resumen: 'Recibe un tema, construye antes de que se acabe el tiempo y visita las obras.',
		ilustracion: '/juegos/partidas/construye.webp',
		accion: jugar('construye')
	},
	{
		id: 'buscaminas',
		nombre: 'Buscaminas cooperativo 3D',
		categoria: 'estrategia',
		etiqueta: 'Cooperativo · Estrategia',
		resumen: 'Recorre el tablero que tienes bajo los pies. Marca y revela casillas en equipo.',
		ilustracion: '/juegos/partidas/buscaminas.webp',
		accion: jugar('buscaminas')
	},
	{
		id: 'vuelta-al-faro',
		nombre: 'Vuelta al Faro',
		categoria: 'carreras',
		etiqueta: 'Carreras',
		resumen: 'Corre en una pista con puntos de control y comparte la sala con tus amigos.',
		ilustracion: '/juegos/partidas/vuelta-al-faro.webp',
		accion: jugar('vuelta-al-faro')
	}
];

/** Experiencias visibles con un filtro. «todas» muestra el catálogo completo. */
export function filtrar(lista: Experiencia[], filtro: Categoria | 'todas'): Experiencia[] {
	return filtro === 'todas' ? lista : lista.filter((e) => e.categoria === filtro);
}

/** «1 experiencia», «3 experiencias». */
export function contarExperiencias(n: number): string {
	return `${n} ${n === 1 ? 'experiencia' : 'experiencias'}`;
}

/** Enlaces del pie: las páginas de siempre siguen a un clic (las rutas viejas no se mueven). */
export const pie: ({ texto: string } & Destino)[] = [
	{ texto: 'Proyectos', ...destinos.proyectos },
	{ texto: 'Crea con nosotros', ...destinos.colaborar },
	{ texto: 'Acerca de', ...destinos.acerca },
	{ texto: 'Términos', ...destinos.terminos },
	{ texto: 'Privacidad', ...destinos.privacidad }
];
