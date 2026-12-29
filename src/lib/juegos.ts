/**
 * Los juegos de NiniDev20: una sola lista para la portada y /recreo/.
 *
 * Para sumar un juego se agrega aquí su ficha con un clip de juego real (static/juegos/clips/) y
 * aparece solo en las dos páginas. Van del más nuevo al más viejo según `desde`, y el más nuevo es el
 * destacado de la portada. No importa en qué lugar de la lista se escriba la ficha.
 * Regla de la spec: solo entran juegos con repo público, y cada uno dice cómo está de verdad.
 */
import { destinos, type Destino } from './destinos';

export const ESTADOS_JUEGO = {
	juega: 'Juega ya',
	pruebas: 'En pruebas',
	camino: 'En camino',
	/** Cerrado por ahora: sin botón de jugar ni conteo en toda la web, aunque la ficha conserve `jugar`. */
	pronto: 'Próximamente'
} as const;
export type EstadoJuego = keyof typeof ESTADOS_JUEGO;

export interface Juego {
	id: string;
	nombre: string;
	genero: string;
	/** Una frase que da ganas de entrar. */
	frase: string;
	resumen: string;
	estado: EstadoJuego;
	/** Día en que nació su repo (AAAA-MM-DD). Con la misma fecha manda el orden de la lista. */
	desde: string;
	repo: string;
	/** Dónde se juega. Sin esto, la ficha lleva al código. */
	jugar?: Destino;
	/** Video corto y mudo de juego real, con el mismo primer cuadro que su imagen. */
	clip?: string;
	poster: string;
	/** Portada ilustrada de Arais (static/anime/<portada>.avif y .webp): se ve antes del video. */
	portada?: string;
	/** El arte es de píxeles: se agranda sin suavizar. */
	pixel?: boolean;
	/** Qué se ve en el clip, para quien no lo ve. */
	descripcion: string;
	/** Color del juego y fondo sobre el que se lee su texto. */
	acento: string;
	fondo: string;
}

/** Un clip de juego real con su imagen: lo que necesita una ventana. */
export type Toma = Pick<Juego, 'clip' | 'poster' | 'portada' | 'pixel' | 'descripcion'>;

const clip = (id: string) => ({ clip: `/juegos/clips/${id}.mp4`, poster: `/juegos/clips/${id}.webp` });
const repo = (id: string) => `https://github.com/ninidev20/${id}`;

const fichas: readonly Juego[] = [
	{
		id: 'noctara',
		nombre: 'Noctara',
		genero: 'Acción · Hordas sin fin',
		frase: 'Te vuelves lo que practicas.',
		resumen: 'Inventa tus hechizos, renace en otra raza y mira hasta qué ola de la noche llegas.',
		estado: 'juega',
		desde: '2026-12-25',
		repo: repo('noctara'),
		jugar: destinos.noctara,
		...clip('noctara'),
		portada: 'noctara',
		pixel: true,
		descripcion: 'Noctara: un héroe con martillo pelea contra una horda en un bosque de noche',
		acento: '#ffb44d',
		fondo: '#12262b'
	},
	{
		id: 'aevora',
		nombre: 'Aevora',
		genero: 'Aventura · Fantasía acogedora',
		frase: 'Un pueblo con un misterio en el molino.',
		resumen: 'Camina, habla con la gente y hornea pan. Este pueblo nuevo se está armando.',
		estado: 'pronto',
		desde: '2026-12-18',
		repo: repo('aevora'),
		jugar: destinos.aevora,
		...clip('aevora'),
		portada: 'aevora',
		pixel: true,
		descripcion: 'Aevora: un viajero de bufanda amarilla cruza la plaza de un pueblo con cerezos, un pozo y un molino',
		acento: '#ffc4d8',
		fondo: '#3a2234'
	},
	{
		id: 'myria',
		nombre: 'Myria',
		genero: 'Mundos de bloques',
		frase: 'Un mundo por bloques.',
		resumen: 'Levanta tu casa, vence al guardián del claro y juega con tus amigos por enlace.',
		estado: 'pronto',
		desde: '2026-12-11',
		repo: repo('myria'),
		jugar: destinos.myriaMundos,
		...clip('myria'),
		portada: 'myria',
		descripcion: 'Myria: una aventurera de pelo morado sale de un pueblo de casas de bloques y pelea contra un guardián de piedra',
		acento: '#91edbf',
		fondo: '#2b2352'
	},
	{
		id: 'pumzaka',
		nombre: 'Pumzaka',
		genero: 'Disparos · Contra bots',
		frase: 'Abres el enlace y ya estás disparando.',
		resumen: 'Diez modos contra bots: por equipos, zombis, carros, helicópteros y un battle royale con aguacero.',
		estado: 'juega',
		desde: '2026-12-26',
		repo: repo('pumzaka'),
		jugar: destinos.pumzaka,
		...clip('pumzaka'),
		portada: 'pumzaka',
		descripcion: 'Pumzaka: un obrero baila frente a un bus diablo rojo y luego se ve la partida en primera persona',
		acento: '#ffcc2e',
		fondo: '#3b1220'
	},
	{
		id: 'heliara',
		nombre: 'Heliara',
		genero: 'Carreras · Con objetos',
		frase: 'Rompe la piñata y que el de atrás se cuide.',
		resumen: 'Derrapa, rompe piñatas y suelta objetos, solo, con amigos por enlace o con gente al azar. La demo trae la pista de Costa Mangle.',
		estado: 'pruebas',
		desde: '2026-12-28',
		repo: repo('heliara'),
		jugar: destinos.heliara,
		...clip('heliara'),
		descripcion: 'Heliara: una rana dorada en un carrito raspa una curva, rompe una piñata y esquiva una bola de raspao',
		acento: '#ffd23f',
		fondo: '#2c2240'
	},
	{
		id: 'zadkira',
		nombre: 'Zadkira',
		genero: 'Zombis · Por oleadas',
		frase: 'Si amanece prendido, descansan.',
		resumen: 'Los muertos vienen a apagar el farol. Mejora tus armas y aguanta la noche, solo, con amigos o con gente al azar. La demo trae La Plaza y dos clases.',
		estado: 'pruebas',
		desde: '2026-12-28',
		repo: repo('zadkira'),
		jugar: destinos.zadkira,
		...clip('zadkira'),
		descripcion: 'Zadkira: una herrera con un mazo enorme pelea contra muertos en la plaza de un pueblo de noche, junto a un bus de colores',
		acento: '#c9a2ff',
		fondo: '#1d1238'
	},
	{
		id: 'villamona',
		nombre: 'Villamona',
		genero: 'Casas y ropa · Vida junto al mar',
		frase: 'Tu ropa, tu casa y el mar enfrente.',
		resumen: 'Viste a tu personaje, decora tu casa, adopta una mascota y ayuda a doce vecinos. Juega a tu ritmo, con amigos de visita o con gente en la plaza.',
		estado: 'pruebas',
		desde: '2026-12-28',
		repo: repo('villamona'),
		jugar: destinos.villamona,
		...clip('villamona'),
		descripcion: 'Villamona: una pelirroja con boina pasea a su perrito por el cerro, navega por la bahía, baila en su sala y maneja un carrito rosado',
		acento: '#7fe6df',
		fondo: '#0f3f46'
	}
];

/** Lo nuevo primero: siempre. */
export const juegos: readonly Juego[] = [...fichas].sort((a, b) => b.desde.localeCompare(a.desde));

/** Lo que se ve en «Myria por dentro»: el camino al puente, una carrera y el Buscaminas. */
export const myriaPorDentro: Toma = {
	...clip('myria-partidas'),
	descripcion: 'Myria: el camino al puente, un carrito en la pista de Vuelta al Faro y un tablero de Buscaminas que se destapa'
};

export const destacado = juegos[0];

/** Se puede jugar hoy. */
export const seJuega = (j: Juego) => !!j.jugar && j.estado !== 'pronto';
/** Está como «Próximamente»: lo consultan la cuenta, /proyectos y lo de Myria en la portada y en Recreo. */
export const vienePronto = (id: string) => juegos.some((j) => j.id === id && j.estado === 'pronto');
/** «Heliara, Zadkira y Noctara»: los que se juegan hoy, para describir la página. */
export const nombresAbiertos = new Intl.ListFormat('es').format(juegos.filter(seJuega).map((j) => j.nombre));

/** El botón de cada juego según cómo está. Lo que se abre se juega; la etiqueta ya dice si está en pruebas. */
export function accionDe(j: Juego): { texto: string } & Destino {
	if (j.jugar && seJuega(j)) return { texto: 'Jugar', ...j.jugar };
	return { texto: 'Ver el código', href: j.repo, externo: true };
}
