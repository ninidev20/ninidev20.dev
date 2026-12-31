import type { Cobrador } from './cobros.ts';

/**
 * Lo que se ve en la biblioteca y lo que se vende. Nada de aquí es secreto.
 *
 * Vender un juego: sus datos con quien cobra van en `venta.cobro`, y su nombre en `venta.cobra`. Con eso
 * una compra ya entra a la cuenta, pero no se ofrece a nadie. Encenderla: `abierta: true`. Hasta entonces
 * el juego va completo y gratis. Ponerla en pausa sin regalar el juego: `pronto: true`. Los pasos con cada empresa están en docs/pagos.md.
 */
/** La organización en Polar: hace falta mientras haya compras hechas allá. */
export const ORGANIZACION = '0437f4cc-f6db-4fca-a383-4d38bb158579';

/**
 * Si se le pregunta a Polar una vez al día si cada compra sigue en pie. Va en `false` ANTES de cerrar la
 * cuenta de Polar: cerrada, contestaría que ninguna clave existe y la gente perdería lo que ya pagó.
 */
export const REVISAR_POLAR = true;

/** Con qué se cobra algo en cada empresa: lo que abre su página de pago y el producto que nombra en su aviso. */
export type ConQueCobrar = Readonly<Record<Cobrador, { pago: string; producto: string }>>;
export interface Venta {
	precio: string;
	/** Quién cobra las compras nuevas, por su nombre en `cobros.ts`. Cambiarlo no toca lo ya comprado. */
	cobra: Cobrador;
	/**
	 * Polar: el Checkout Link y el ID del beneficio License Keys. No se borra al cambiar de empresa, porque
	 * con él se reconocen las claves vendidas. Tebex: el número del paquete, en los dos.
	 */
	cobro: ConQueCobrar;
	/** Si se ofrece al público. */
	abierta: boolean;
	/** En pausa: queda la demo y no se puede comprar. Lo ya comprado y los reembolsos siguen igual. */
	pronto?: boolean;
}
/**
 * La venta de un juego que solo se cobra con Tebex. El número del paquete no es secreto y sale en el panel
 * de Tebex. Vacío, el juego sigue igual que antes: ni se ofrece ni dice «muy pronto».
 */
const conTebex = (paquete: string): Venta => ({ precio: '4.99 USD', cobra: 'tebex', cobro: { tebex: { pago: paquete, producto: paquete } }, abierta: true });
/** Monedas que se compran con dinero. Sin `cobro` de quien cobra hoy, no se puede pagar. */
export interface Paquete {
	id: string;
	monedas: number;
	centavos: number;
	/** Por cada quien que cobra: el enlace de pago y el producto que nombra en su aviso. */
	cobro: ConQueCobrar;
}
/** La moneda de la cuenta: una sola para todos los juegos. Los pasos para encenderla están en docs/ninarios.md. */
export interface Moneda {
	/** Cómo se llama una y cómo se llaman varias. */
	nombre: [string, string];
	/** Quién cobra, por su nombre en `cobros.ts`. Cambiarlo no toca saldos ni compras. */
	cobra: Cobrador;
	/** Si se vende. Apagada, quien ya tiene la suya la sigue usando. */
	abierta: boolean;
	paquetes: readonly Paquete[];
}
const ninarios = (monedas: number, centavos: number, paquete: string): Paquete => ({ id: `${monedas}`, monedas, centavos, cobro: paquete ? { tebex: { pago: paquete, producto: paquete } } : {} });
/**
 * Precios confirmados por Ricardo el 29 dic 2026. Todo lo que se compra con ellos cuesta múltiplos de 250, el
 * paquete más chico: no sobran picos. El tercer dato es el número del paquete en Tebex; vacío, no se puede pagar.
 */
export const NINARIOS: Moneda = {
	nombre: ['ninario', 'ninarios'],
	cobra: 'tebex',
	abierta: true,
	paquetes: [ninarios(250, 299, '7931086'), ninarios(500, 499, '7931088'), ninarios(1000, 899, '7931091'), ninarios(2500, 1999, '7931093'), ninarios(5500, 3999, '7931097')]
};
/** Se vende la moneda y todos los paquetes tienen con qué cobrarse. */
export const daMonedas = (m: Moneda) => m.abierta && m.paquetes.every((p) => p.cobro[m.cobra]?.pago && p.cobro[m.cobra]?.producto);

/** Lo que se compra con ninarios. El `id` no se cambia nunca: con él queda guardado de quién es. */
export interface Cosa {
	id: string;
	nombre: string;
	precio: number;
}
/** Un premio fijo: el id de una cosa o una cantidad de ninarios. */
export type Premio = string | number;
/** Un pase de batalla: un premio por día, todos a la vista antes de pagar. Nada se sortea. */
export interface Pase {
	/** No se cambia nunca: con él se guarda la compra. Empieza por `pase-`. */
	id: string;
	nombre: string;
	precio: number;
	/** Primer día, `2027-02-05`, a medianoche de Panamá. Vacío: apagado. */
	desde: string;
	permanente?: boolean;
	directo?: { paquete: string; abierto: boolean };
	/** Lo de cada día: primero el premio de quien tiene el pase y después, si hay, el de todo el mundo. */
	dias: readonly (readonly [Premio, Premio?])[];
}
/** Lo que un juego vende por ninarios. */
export interface Tienda {
	/** Lo que se compra, en plural. */
	que: string;
	cosas: readonly Cosa[];
	/** Las temporadas del pase, de la más vieja a la más nueva. Las que ya pasaron se quedan: su dueño puede tener premios por recoger. */
	pases?: readonly Pase[];
}
export interface JuegoDeCuenta {
	id: string;
	nombre: string;
	jugar: string;
	imagen: string;
	pixel?: boolean;
	nota: string;
	venta?: Venta;
	tienda?: Tienda;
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
			cobra: 'tebex',
			cobro: {
				polar: { pago: 'https://buy.polar.sh/polar_cl_S6pCpuPnf1gGDDlgAUHXdesqh6dxHLlaHNHg74XozBt', producto: '9304ffc0-6214-457b-8fc1-2ac38a8763ff' },
				tebex: { pago: '7916805', producto: '7916805' }
			},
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
		nota: 'Un mundo de fantasía donde eres lo que practicas. El pueblo de la foto viene en camino.'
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
		tienda: {
			que: 'pinturas',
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
					nombre: 'Pumzaka',
					permanente: true,
					directo: { paquete: '7931117', abierto: true },
					precio: 500,
					desde: '2026-12-31',
					dias: [
						['pinta-21', 'espray-8'], ['espray-10'], ['gente-18'], ['bocina-6', 'gente-16'], ['efecto-6'],
						[50], ['pinta-22', 50], ['espray-11'], ['gente-19'], ['baile-6', 'bocina-5'],
						['espray-12'], ['pinta-23'], ['bocina-7', 'pinta-20'], ['gente-20'], [50],
						['efecto-7', 'espray-9'], ['espray-13'], ['pinta-24'], ['gente-21', 'efecto-5'], ['baile-7'],
						['espray-14'], ['bocina-8'], ['gente-22'], [50], ['pinta-25', 'gente-17'],
						['efecto-8'], ['espray-15'], ['gente-23', 'baile-5'], ['baile-8'], ['pinta-26', 50]
					]
				}
			]
		}
	},
	{
		id: 'heliara',
		nombre: 'Heliara',
		jugar: '/heliara/',
		imagen: '/juegos/clips/heliara.webp',
		nota: 'Carreras en 3D con derrape y objetos. La demo trae Costa Mangle, solo, con amigos o con gente.',
		venta: conTebex('7924688')
	},
	{
		id: 'zadkira',
		nombre: 'Zadkira',
		jugar: '/zadkira/',
		imagen: '/juegos/clips/zadkira.webp',
		nota: 'Zombis por oleadas. Defiende el farol hasta que amanezca. La demo trae La Plaza, solo, con amigos o con gente.',
		venta: conTebex('7924689')
	},
	{
		id: 'villamona',
		nombre: 'Villamona',
		jugar: '/villamona/',
		imagen: '/juegos/clips/villamona.webp',
		nota: 'Viste a tu personaje, decora tu casa junto al mar e invita a tus amigos. La demo trae la calle del mar.',
		venta: conTebex('7924690')
	}
];

export const juegoDe = (id: unknown) => catalogo.find((j) => j.id === id);
/**
 * A qué juego se vuelve al terminar de entrar: `/cuenta?volver=zadkira`. Se pide por su id y la dirección sale de
 * este catálogo, así que nadie puede armar un enlace que mande a otro sitio. Si vino a comprar, eso va primero.
 */
export const volverA = (q: URLSearchParams) => (q.has('comprar') || q.has('gracias') ? undefined : juegoDe(q.get('volver')));
/** El beneficio de Polar con el que se reconocen las claves de un juego, cobre quien cobre hoy. */
export const beneficioDe = (j: JuegoDeCuenta | undefined) => j?.venta?.cobro.polar?.producto ?? '';
export const seVende = (j: JuegoDeCuenta) => {
	const v = j.venta, c = v?.cobro[v.cobra];
	return !!(v?.abierta && c?.pago && c.producto);
};
