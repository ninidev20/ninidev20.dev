// Quién cobra. Todo lo que se vende conoce solo esto: una dirección para
// pagar y un aviso firmado que dice qué pasó. Cada empresa es un `Cobro` con su nombre en `COBROS`.
// Cambiarla no toca lo comprado. Los pasos están en docs/pagos.md.
import { tebex } from './tebex.ts';

/** El nombre de quien cobra en `COBROS`. */
export type Cobrador = string;
interface Compra {
	fechaAviso?: number;
	orden: string;
	producto: string;
	/** Vacía si el aviso no dice de quién es. */
	cuenta: string;
	centavos: number;
	/** Cuántos se pagaron de una vez; uno, si no lo dice. */
	cantidad?: number;
	/** Se pagó con el modo de prueba de quien cobra: no hubo dinero. */
	ensayo?: boolean;
}
export type Aviso =
	| { que: 'nada' }
	| ({ que: 'pagada' } & Compra)
	/** `parte` va de 0 a 1: cuánto del pago se devolvió en total. */
	| ({ que: 'devuelta'; parte: number } & Compra);
/** Lo que se va a pagar. `vuelta` y `atras` son rutas de este sitio. */
export interface Pedido {
	pago: string;
	producto: string;
	cuenta: string;
	/** A dónde se llega después de pagar. */
	vuelta: string;
	/** A dónde se llega si la persona se arrepiente. */
	atras: string;
}
export interface Cobro {
	/** Como lo lee quien va a pagar. */
	nombre: string;
	/** Con qué secreto de Cloudflare se comprueban sus avisos. Vacío si no manda avisos. */
	secreto: string;
	/** La página donde se paga, marcada con la cuenta que va a recibir. */
	abrir(p: Pedido): Promise<string>;
	/** Lo que se contesta si solo está comprobando que la dirección es nuestra. No prueba nada ni entrega nada. */
	saludar?(cuerpo: string): object | null;
	/** Lee un aviso; `null` si la firma no cuadra. La orden, el producto y la cuenta salen de ahí y de ningún otro lado. */
	leer(cabezas: Headers, cuerpo: string, secreto: string): Promise<Aviso[] | null>;
}
export type Cobros = Readonly<Record<Cobrador, Cobro>>;

/** Polar solo abre su enlace: lo comprado se busca con su clave de licencia, en cuentas.ts. */
const polar: Cobro = { nombre: 'Polar', secreto: '', abrir: async (p) => p.pago, leer: async () => null };
export const COBROS: Cobros = { polar, tebex };

/** El cobro y su secreto, si todo lo que necesita está puesto. */
export function listo(cobros: Cobros, cual: Cobrador, llaves: object): { cobro: Cobro; secreto: string } | null {
	const cobro = Object.hasOwn(cobros, cual) ? cobros[cual] : undefined;
	if (!cobro) return null;
	if (!cobro.secreto) return { cobro, secreto: '' };
	const secreto = (llaves as Record<string, unknown>)[cobro.secreto];
	return typeof secreto === 'string' && secreto ? { cobro, secreto } : null;
}
