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
/** Monedas que se compran con dinero. Sin `cobro` de quien cobra hoy, no se puede pagar. */
export interface Paquete {
	id: string;
	monedas: number;
	centavos: number;
	/** Por cada quien que cobra: el enlace de pago y el producto que nombra en su aviso. */
	cobro: ConQueCobrar;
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
			cobra: 'polar',
			cobro: {
				polar: { pago: 'https://buy.polar.sh/polar_cl_S6pCpuPnf1gGDDlgAUHXdesqh6dxHLlaHNHg74XozBt', producto: '9304ffc0-6214-457b-8fc1-2ac38a8763ff' },
				tebex: { pago: '7916805', producto: '7916805' }
			},
			abierta: true,
			// Ricardo, 27 dic 2026: no vender más con Polar mientras Tebex verifica la cuenta. Para volver a vender, se quita.
			pronto: true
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
			]
		}
	}
];

export const juegoDe = (id: unknown) => catalogo.find((j) => j.id === id);
/** El beneficio de Polar con el que se reconocen las claves de un juego, cobre quien cobre hoy. */
export const beneficioDe = (j: JuegoDeCuenta | undefined) => j?.venta?.cobro.polar?.producto ?? '';
export const seVende = (j: JuegoDeCuenta) => {
	const v = j.venta, c = v?.cobro[v.cobra];
	return !!(v?.abierta && c?.pago && c.producto);
};
/** Se venden monedas y todos los paquetes tienen con qué cobrarse. */
export const daMonedas = (m: Monedero) => m.abierta && m.paquetes.every((p) => p.cobro[m.cobra]?.pago && p.cobro[m.cobra]?.producto);
