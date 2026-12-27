import type { Cobrador } from './cobros.ts';

/**
 * Lo que se ve en la biblioteca y lo que se vende. Nada de aquí es secreto.
 *
 * Preparar una venta: en Polar, crear el producto con el beneficio License Keys y un Checkout Link
 * cuya Success URL sea https://ninidev20.dev/cuenta?gracias=<juego>. Después se llenan ORGANIZACION
 * y los datos de `venta`. Con eso una compra ya entra a la cuenta, pero no se ofrece a nadie.
 * Encenderla: `abierta: true`. Hasta entonces el juego va completo y gratis.
 */
export const ORGANIZACION = '0437f4cc-f6db-4fca-a383-4d38bb158579';

export interface Venta {
	precio: string;
	/** Enlace de pago (Checkout Link). */
	pago: string;
	/** ID del beneficio License Keys: así la clave de un juego no abre otro. */
	beneficio: string;
	/** Si se ofrece al público. */
	abierta: boolean;
}
/** Monedas que se compran con dinero. Sin `cobro` de quien cobra hoy, no se puede pagar. */
export interface Paquete {
	id: string;
	monedas: number;
	centavos: number;
	/** Por cada quien que cobra: el enlace de pago y el producto que nombra en su aviso. */
	cobro: Readonly<Record<Cobrador, { pago: string; producto: string }>>;
}
/** Lo que se compra con monedas. El `id` no se cambia nunca: con él queda guardado de quién es. */
export interface Cosa {
	id: string;
	nombre: string;
	precio: number;
}
/** La tienda de monedas de un juego. Los pasos para encenderla están en docs/monedero.md. */
export interface Monedero {
	/** Cómo se llama una y cómo se llaman varias. */
	moneda: [string, string];
	/** Lo que se compra, en plural. */
	que: string;
	/** Quién cobra, por su nombre en `cobros.ts`. Vacío mientras no haya nadie; cambiarlo no toca saldos ni compras. */
	cobra: Cobrador;
	/** Si se venden monedas. Apagada, quien ya tiene las suyas las sigue usando. */
	abierta: boolean;
	paquetes: readonly Paquete[];
	cosas: readonly Cosa[];
	/** Las temporadas del pase, de la más vieja a la más nueva. Las que ya pasaron se quedan: su dueño puede tener premios por recoger. */
	pases?: readonly Pase[];
}
/** Un premio fijo: el id de una cosa o una cantidad de monedas. */
export type Premio = string | number;
/** Un pase de temporada: un premio por día, todos a la vista antes de pagar. Nada se sortea. */
export interface Pase {
	/** No se cambia nunca: con él se guarda la compra. Empieza por `pase-`. */
	id: string;
	nombre: string;
	precio: number;
	/** Primer día, `2027-02-05`, a medianoche de Panamá. Vacío: apagado. */
	desde: string;
	/** Lo de cada día: primero el premio de quien tiene el pase y después, si hay, el de todo el mundo. */
	dias: readonly (readonly [Premio, Premio?])[];
}
export interface JuegoDeCuenta {
	id: string;
	nombre: string;
	jugar: string;
	imagen: string;
	pixel?: boolean;
	nota: string;
	venta?: Venta;
	monedero?: Monedero;
	/** Los mismos que lleva el juego. Con todos se gana el platino. */
	logros?: readonly { id: string; nombre: string; nota: string }[];
}

export const catalogo: readonly JuegoDeCuenta[] = [
	{
		id: 'noctara',
		nombre: 'Noctara',
		jugar: '/noctara/',
		imagen: '/juegos/clips/noctara.webp',
		pixel: true,
		nota: 'ARPG de hordas sin fin en el mundo de Aevora. Arma tus propios hechizos y vuélvete lo que practicas.',
		venta: {
			precio: '4.99 USD',
			pago: 'https://buy.polar.sh/polar_cl_S6pCpuPnf1gGDDlgAUHXdesqh6dxHLlaHNHg74XozBt',
			beneficio: '9304ffc0-6214-457b-8fc1-2ac38a8763ff',
			abierta: true
		},
		logros: [
			{ id: 'regalada', nombre: 'A caballo regalado', nota: 'Llegar a la ola 10 con el arma del principio.' },
			{ id: 'intocable', nombre: 'Ni me despeinaste', nota: 'Atravesar 60 ataques en una vida.' },
			{ id: 'millon', nombre: 'Se me fue la mano', nota: 'Pegar un millón de un solo golpe.' },
			{ id: 'pacifico', nombre: 'Objetor de conciencia', nota: 'Pasar la ola 5 sin lanzar un hechizo.' },
			{ id: 'sabio', nombre: 'Químico de garaje', nota: 'Descubrir las quince reacciones.' },
			{ id: 'saco', nombre: 'Saco de papas', nota: 'Aguantar 120 golpes en una vida.' },
			{ id: 'joyero', nombre: 'De punta en blanco', nota: 'Llevar armadura, anillo y collar épicos o mejores.' },
			{ id: 'terco', nombre: 'Terco de profesión', nota: 'Mejorar un arma diez veces.' },
			{ id: 'monte', nombre: 'Vine por la madera', nota: 'Sumar 100 de Recolección en una vida.' },
			{ id: 'final', nombre: 'Buenos días', nota: 'Vencer a La Noche.' },
			{ id: 'jefes', nombre: 'Los tres del cuento', nota: 'Vencer a los tres jefes en una vida.' },
			{ id: 'hondo', nombre: 'Aquí ya no hay mapa', nota: 'Llegar a la ola 30.' },
			{ id: 'rico', nombre: 'Colchón con monedas', nota: 'Tener 3000 de oro a la vez.' }
		]
	},
	{
		id: 'aevora',
		nombre: 'Aevora',
		jugar: '/aevora/',
		imagen: '/juegos/clips/aevora.webp',
		pixel: true,
		nota: 'Un mundo de fantasía donde eres lo que practicas. Es un prototipo: el pueblo de la foto viene en camino.'
	},
	{
		id: 'myria',
		nombre: 'Myria',
		jugar: '/myria/mundos',
		imagen: '/juegos/clips/myria.webp',
		nota: 'Mundos de bloques para construir, explorar y jugar con otros.'
	},
	{
		id: 'pumzaka',
		nombre: 'Pumzaka',
		jugar: '/pumzaka/',
		imagen: '/juegos/clips/pumzaka.webp',
		nota: 'Disparos contra bots en diez modos, de equipos a battle royale. Abres el enlace y ya estás jugando.',
		// 100 monedas valen un dólar, y todo cuesta múltiplos del paquete chico: no sobran picos.
		monedero: {
			moneda: ['chenchén', 'chenchenes'],
			que: 'pinturas',
			cobra: '',
			abierta: false,
			paquetes: [
				{ id: '500', monedas: 500, centavos: 499, cobro: {} },
				{ id: '1000', monedas: 1000, centavos: 899, cobro: {} },
				{ id: '2500', monedas: 2500, centavos: 1999, cobro: {} }
			],
			cosas: [
				{ id: 'tucan', nombre: 'Tucán', precio: 250 },
				{ id: 'casete', nombre: 'Casete', precio: 250 },
				{ id: 'volcan', nombre: 'Volcán', precio: 250 },
				{ id: 'arrecife', nombre: 'Arrecife', precio: 250 },
				{ id: 'arcade', nombre: 'Arcade', precio: 500 },
				{ id: 'boquete', nombre: 'Neblina de Boquete', precio: 250 },
				{ id: 'neon', nombre: 'Neón', precio: 500 },
				{ id: 'mango', nombre: 'Mango con sal', precio: 250 },
				{ id: 'dragon', nombre: 'Dragón de papel', precio: 500 },
				{ id: 'aurora', nombre: 'Aurora', precio: 500 }
			],
			// Cada id dice qué es dentro del juego: la clase de cosa y su número, que tampoco cambia nunca.
			pases: [
				{
					id: 'pase-1',
					nombre: 'Carnaval',
					precio: 500,
					desde: '',
					dias: [
						['pinta-21', 'espray-8'], ['espray-10'], ['gente-18'], ['bocina-6', 'gente-16'], ['efecto-6'],
						[50], ['pinta-22', 50], ['espray-11'], ['gente-19'], ['baile-6', 'bocina-5'],
						['espray-12'], ['pinta-23'], ['bocina-7', 'pinta-20'], ['gente-20'], [50],
						['efecto-7', 'espray-9'], ['espray-13'], ['pinta-24'], ['gente-21', 'efecto-5'], ['baile-7'],
						['espray-14'], ['bocina-8', 50], ['gente-22'], [50], ['pinta-25', 'gente-17'],
						['efecto-8'], ['espray-15'], ['gente-23', 'baile-5'], ['baile-8'], ['pinta-26']
					]
				}
			]
		}
	}
];

export const juegoDe = (id: unknown) => catalogo.find((j) => j.id === id);
/** Lista para recibir compras, se ofrezca o no. */
export const seCobra = (j: JuegoDeCuenta, organizacion = ORGANIZACION) =>
	!!(organizacion && j.venta?.pago && j.venta.beneficio);
export const seVende = (j: JuegoDeCuenta, organizacion = ORGANIZACION) =>
	!!j.venta?.abierta && seCobra(j, organizacion);
/** Se venden monedas y todos los paquetes tienen con qué cobrarse. */
export const daMonedas = (m: Monedero) => m.abierta && m.paquetes.every((p) => p.cobro[m.cobra]?.pago && p.cobro[m.cobra]?.producto);
