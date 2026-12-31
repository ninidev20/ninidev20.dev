// Tebex como quien cobra: abre su página de pago y lee sus avisos. Documentación: https://docs.tebex.io/developers
// Todo lo que es de Tebex vive aquí y en cesta.ts; el resto de la tienda no sabe quién cobra.
import type { Aviso, Cobro } from './cobros.ts';

const utf8 = new TextEncoder();
const bytes = (hex: string) => Uint8Array.from(hex.match(/../g) ?? [], (x) => parseInt(x, 16));
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

/** Firman el SHA-256 del cuerpo, escrito en hexadecimal, con HMAC-SHA256. */
async function firmado(cuerpo: string, firma: string | null, secreto: string) {
	if (!secreto || !firma || !/^[0-9a-f]{64}$/i.test(firma)) return false;
	const llave = await crypto.subtle.importKey('raw', utf8.encode(secreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
	return crypto.subtle.verify('HMAC', llave, bytes(firma), utf8.encode(hex(await crypto.subtle.digest('SHA-256', utf8.encode(cuerpo)))));
}

interface Precio {
	amount?: number;
	currency?: string;
}
interface Pago {
	transaction_id?: string;
	status?: { id?: number };
	payment_method?: { name?: string };
	custom?: { cuenta?: unknown } | null;
	products?: { id?: number | string; quantity?: number; paid_price?: Precio; custom?: { cuenta?: unknown } | null }[];
}
/** Los estados de un pago que importan aquí. */
const COMPLETO = 1, DEVUELTO = 2, CONTRACARGO = 3;

/** Una disputa abierta no quita nada: se espera a ver quién la gana. */
function que(tipo: unknown, estado: number | undefined): 'pagada' | 'devuelta' | null {
	if (tipo === 'payment.completed') return estado === COMPLETO ? 'pagada' : null;
	if (tipo === 'payment.refunded' || tipo === 'payment.dispute.lost') return 'devuelta';
	if (tipo === 'payment.dispute.closed') return estado === DEVUELTO || estado === CONTRACARGO ? 'devuelta' : null;
	return null;
}

export const tebex: Cobro = {
	nombre: 'Tebex',
	secreto: 'TEBEX_AVISOS',
	// La cesta se arma en el navegador de quien paga (cesta.ts): así no hace falta guardar aquí la llave
	// privada, que da acceso a toda la tienda, y Tebex ve la dirección de la persona y no la del servidor.
	abrir: async ({ pago, cuenta, vuelta, atras }) => `/cuenta/pagar#${new URLSearchParams({ paquete: pago, cuenta, vuelta, atras })}`,
	// Lo mandan antes de mostrar su primer aviso, cuando todavía no hay secreto: por eso no pide firma.
	saludar(cuerpo) {
		try {
			const a = JSON.parse(cuerpo) as { id?: unknown; type?: unknown } | null;
			return a?.type === 'validation.webhook' && typeof a.id === 'string' && /^[\w-]{1,100}$/.test(a.id) ? { id: a.id } : null;
		} catch {
			return null;
		}
	},
	async leer(cabezas, cuerpo, secreto) {
		if (!(await firmado(cuerpo, cabezas.get('x-signature'), secreto))) return null;
		const a = JSON.parse(cuerpo) as { type?: string; date?: string; subject?: Pago };
		const p = a.subject, paso = que(a.type, p?.status?.id);
		if (!paso || !p?.transaction_id) return [];
		return (p.products ?? []).map((x): Aviso => {
			const cuenta = p.custom?.cuenta ?? x.custom?.cuenta, producto = String(x.id ?? '');
			const fecha = Date.parse(a.date ?? '');
			const compra = {
				...(Number.isFinite(fecha) ? { fechaAviso: fecha } : {}),
				orden: `${p.transaction_id}:${producto}`,
				producto,
				cuenta: typeof cuenta === 'string' ? cuenta : '',
				centavos: x.paid_price?.currency === 'USD' ? Math.round((x.paid_price.amount ?? 0) * 100) : 0,
				cantidad: Math.max(1, Math.trunc(Number(x.quantity) || 1)),
				ensayo: /^test\b/i.test(p.payment_method?.name ?? '')
			};
			// Tebex solo devuelve pagos completos.
			return paso === 'devuelta' ? { que: paso, parte: 1, ...compra } : { que: paso, ...compra };
		});
	}
};
