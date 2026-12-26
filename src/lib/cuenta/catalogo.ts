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
export interface JuegoDeCuenta {
	id: string;
	nombre: string;
	jugar: string;
	imagen: string;
	pixel?: boolean;
	nota: string;
	venta?: Venta;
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
		nota: 'Disparos contra bots en diez modos, de equipos a battle royale. Abres el enlace y ya estás jugando.'
	}
];

export const juegoDe = (id: unknown) => catalogo.find((j) => j.id === id);
/** Lista para recibir compras, se ofrezca o no. */
export const seCobra = (j: JuegoDeCuenta, organizacion = ORGANIZACION) =>
	!!(organizacion && j.venta?.pago && j.venta.beneficio);
export const seVende = (j: JuegoDeCuenta, organizacion = ORGANIZACION) =>
	!!j.venta?.abierta && seCobra(j, organizacion);
