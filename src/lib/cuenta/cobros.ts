// Quién cobra. La tienda solo conoce esto: una dirección para pagar y un aviso firmado que dice qué pasó.
// Para cambiar de empresa se suma aquí otro `Cobro`; los saldos y lo comprado no se tocan.
import type { Llaves } from './puertas.ts';

export type Cobrador = 'polar';
export type Aviso =
	| { que: 'nada' }
	| { que: 'pagada'; orden: string; producto: string; cuenta: string; centavos: number }
	/** `parte` va de 0 a 1: cuánto del pago se devolvió en total. */
	| { que: 'devuelta'; orden: string; producto: string; cuenta: string; centavos: number; parte: number };
export interface Cobro {
	nombre: string;
	secreto: keyof Llaves;
	/** La página donde se paga, marcada con la cuenta que va a recibir. */
	abrir(pago: string, cuenta: string): Promise<string>;
	/** Lee un aviso; `null` si la firma no cuadra. */
	leer(cabezas: Headers, cuerpo: string, secreto: string, ahora?: number): Promise<Aviso | null>;
}

const letras = new TextEncoder();
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
/** Firma de Standard Webhooks: HMAC de `id.hora.cuerpo`, con cinco minutos de tolerancia. */
async function firmado(h: Headers, cuerpo: string, secreto: string, ahora: number) {
	const id = h.get('webhook-id'), hora = h.get('webhook-timestamp'), firmas = (h.get('webhook-signature') ?? '').split(' ').flatMap((f) => (f.startsWith('v1,') ? [f.slice(3)] : []));
	if (!id || !hora || !firmas.length || !(Math.abs(ahora / 1000 - Number(hora)) < 300)) return false;
	// Polar cambió la llave el 8 de septiembre de 2026: antes, el secreto entero; ahora, lo que lleva dentro.
	const llaves: Uint8Array[] = [letras.encode(secreto)];
	try {
		llaves.push(bytes(secreto.replace(/^whsec_/, '')));
	} catch {
		// No venía en base64: queda la otra.
	}
	for (const l of llaves) {
		const k = await crypto.subtle.importKey('raw', l as BufferSource, { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
		for (const f of firmas) {
			try {
				if (await crypto.subtle.verify('HMAC', k, bytes(f) as BufferSource, letras.encode(`${id}.${hora}.${cuerpo}`))) return true;
			} catch {
				// Una firma mal escrita no cuenta.
			}
		}
	}
	return false;
}

const polar: Cobro = {
	nombre: 'Polar',
	secreto: 'POLAR_AVISOS',
	async abrir(pago, cuenta) {
		const u = new URL(pago);
		// Polar copia `reference_id` a la orden, y vuelve en el aviso.
		u.searchParams.set('reference_id', cuenta);
		return u.href;
	},
	async leer(h, cuerpo, secreto, ahora = Date.now()) {
		if (!(await firmado(h, cuerpo, secreto, ahora))) return null;
		const { type, data: o } = JSON.parse(cuerpo) as { type: string; data: { id: string; product_id: string | null; status: string; net_amount: number; refunded_amount: number; metadata?: Record<string, unknown> } };
		if (type !== 'order.paid' && type !== 'order.refunded') return { que: 'nada' };
		const base = { orden: String(o.id), producto: String(o.product_id ?? ''), cuenta: String(o.metadata?.reference_id ?? ''), centavos: Number(o.net_amount) || 0 };
		if (type === 'order.paid') return { que: 'pagada', ...base };
		return { que: 'devuelta', ...base, parte: o.status === 'refunded' || !(o.net_amount > 0) ? 1 : Math.min(1, Math.max(0, o.refunded_amount / o.net_amount)) };
	}
};
export const COBROS: Record<Cobrador, Cobro> = { polar };
