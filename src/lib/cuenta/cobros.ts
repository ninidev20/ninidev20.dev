// Quién cobra. La tienda solo conoce esto: una dirección para pagar y un aviso firmado que dice qué pasó.
// Aquí va cada empresa como un `Cobro`, con su nombre en `COBROS`. Hoy no hay ninguna, así que nada se puede pagar.
// Cambiarla no toca los saldos ni lo comprado.

/** El nombre de quien cobra en `COBROS`. */
export type Cobrador = string;
export type Aviso =
	| { que: 'nada' }
	| { que: 'pagada'; orden: string; producto: string; cuenta: string; centavos: number }
	/** `parte` va de 0 a 1: cuánto del pago se devolvió en total. */
	| { que: 'devuelta'; orden: string; producto: string; cuenta: string; centavos: number; parte: number };
export interface Cobro {
	/** Como lo lee quien va a pagar. */
	nombre: string;
	/** Con qué secreto de Cloudflare se comprueban sus avisos. */
	secreto: string;
	/** La página donde se paga, marcada con la cuenta que va a recibir. */
	abrir(pago: string, cuenta: string): Promise<string>;
	/** Lee un aviso; `null` si la firma no cuadra. La orden, el producto y la cuenta salen de ahí y de ningún otro lado. */
	leer(cabezas: Headers, cuerpo: string, secreto: string, ahora?: number): Promise<Aviso | null>;
}
export type Cobros = Readonly<Record<Cobrador, Cobro>>;
export const COBROS: Cobros = {};

/** El cobro y su secreto, si los dos están puestos. */
export function listo(cobros: Cobros, cual: Cobrador, llaves: object): { cobro: Cobro; secreto: string } | null {
	const cobro = Object.hasOwn(cobros, cual) ? cobros[cual] : undefined, secreto = cobro && (llaves as Record<string, unknown>)[cobro.secreto];
	return cobro && typeof secreto === 'string' && secreto ? { cobro, secreto } : null;
}
