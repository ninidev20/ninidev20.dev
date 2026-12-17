/**
 * Una sola fuente de destinos para la portada, la barra y /games/.
 *
 * Regla del rediseño (paquete de Arais, 2026-12-16): solo se enlazan rutas que
 * responden hoy. Cuando una ruta nueva esté lista (por ejemplo /kinetra/), se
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
	herramientas: { href: '/essia/', externo: true },
	juegos: { href: '/games/' },
	comunidad: { href: '/#comunidad' },
	colaborar: { href: '/crea-con-nosotros' },
	acerca: { href: '/acerca' },
	proyectos: { href: '/proyectos' },
	discord: { href: discord, externo: true },
	github: { href: 'https://github.com/ninidev20', externo: true },
	eidos: { href: '/eidos/', externo: true },
	// La ruta /kinetra/ todavía no existe: se usa el subdominio publicado.
	kinetra: { href: 'https://kinetra.essia.ninidev20.dev/', externo: true },
	// Myria ya responde en ninidev20.dev/myria/ (PR #42 de ninidev20/myria).
	myria: { href: '/myria/', externo: true },
	myriaCatalogo: { href: '/myria/explorar', externo: true },
	myriaIslaUmbral: { href: '/myria/jugar', externo: true },
	myriaPartida: { href: '/myria/partida', externo: true }
} satisfies Record<string, Destino>;

export const destinos: { readonly [K in keyof typeof tabla]: Destino } = tabla;

/** Barra global: intenciones, no productos. GitHub va aparte como salida secundaria. */
export const barra: ({ texto: string } & Destino)[] = [
	{ texto: 'Herramientas', ...destinos.herramientas },
	{ texto: 'Juegos', ...destinos.juegos },
	{ texto: 'Comunidad', ...destinos.comunidad }
];

export interface Destacado {
	id: string;
	nombre: string;
	/** Qué es, en pocas palabras. */
	tipo?: string;
	estado: string;
	resumen: string;
	imagen: { src: string; alt: string; ancho: number; alto: number; credito?: string };
	icono: string;
	accion: { texto: string } & Destino;
	codigo: string;
}

/**
 * Tres destacados de la portada. Al crecer, se rotan aquí; la barra no cambia.
 * Las imágenes de Eidos y Kinetra son capturas reales; la de Myria es arte conceptual y lo dice.
 */
export const destacados: Destacado[] = [
	{
		id: 'myria',
		nombre: 'Myria',
		estado: 'Jugable · vista previa',
		resumen:
			'Explora, construye y prueba minijuegos en el navegador. Abre un mundo o invita a un amigo desde el juego.',
		imagen: {
			src: '/portada/myria-arte-conceptual.webp',
			alt: 'Ilustración conceptual de islas flotantes en Myria',
			ancho: 800,
			alto: 450,
			credito: 'Arte conceptual'
		},
		icono: '/portada/myria.svg',
		accion: { texto: 'Explorar Myria', ...destinos.myriaCatalogo },
		codigo: 'https://github.com/ninidev20/myria'
	},
	{
		id: 'eidos',
		nombre: 'Eidos',
		tipo: 'Editor visual web',
		estado: 'Disponible',
		resumen: 'Arma una página moviendo bloques sobre un lienzo. Prueba el editor en tu navegador.',
		imagen: { src: '/portada/eidos-demo.webp', alt: 'Captura real de Eidos', ancho: 800, alto: 500 },
		icono: '/portada/eidos.webp',
		accion: { texto: 'Abrir Eidos', ...destinos.eidos },
		codigo: 'https://github.com/ninidev20/essia-eidos'
	},
	{
		id: 'kinetra',
		nombre: 'Kinetra',
		tipo: 'Animación 2D',
		estado: 'Disponible',
		resumen: 'Separa un personaje en partes y dale movimiento desde una línea de tiempo.',
		imagen: {
			src: '/portada/kinetra-caminar.webp',
			alt: 'Captura real de Kinetra',
			ancho: 800,
			alto: 500
		},
		icono: '/portada/kinetra.svg',
		accion: { texto: 'Abrir Kinetra', ...destinos.kinetra },
		codigo: 'https://github.com/ninidev20/essia-kinetra'
	}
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
	ilustracion: string;
	/** Abre la partida real de esa experiencia en Myria. */
	accion: { texto: string } & Destino;
}

/** Enlace directo a la partida de una experiencia: /myria/partida?j=<id>. */
function jugar(id: string): Experiencia['accion'] {
	return { texto: 'Jugar', href: `${destinos.myriaPartida.href}?j=${id}`, externo: true };
}

/**
 * Catálogo de /games/: datos estáticos. Solo lo que ya existe dentro de Myria.
 * Aevora no aparece aquí hasta que Ricardo lo autorice.
 */
export const experiencias: Experiencia[] = [
	{
		id: 'construye',
		nombre: 'Construye en 3 minutos',
		categoria: 'creatividad',
		etiqueta: 'Creatividad',
		resumen: 'Recibe un tema, construye antes de que se acabe el tiempo y visita las obras.',
		ilustracion: '/juegos/creatividad.svg',
		accion: jugar('construye')
	},
	{
		id: 'buscaminas',
		nombre: 'Buscaminas cooperativo 3D',
		categoria: 'estrategia',
		etiqueta: 'Cooperativo · Estrategia',
		resumen: 'Recorre el tablero que tienes bajo los pies. Marca y revela casillas en equipo.',
		ilustracion: '/juegos/estrategia.svg',
		accion: jugar('buscaminas')
	},
	{
		id: 'vuelta-al-faro',
		nombre: 'Vuelta al Faro',
		categoria: 'carreras',
		etiqueta: 'Carreras',
		resumen: 'Corre en una pista con puntos de control y comparte la sala con tus amigos.',
		ilustracion: '/juegos/carreras.svg',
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
	{ texto: 'Acerca de', ...destinos.acerca }
];
