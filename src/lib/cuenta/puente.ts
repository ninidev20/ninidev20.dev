// Lo que la página de la cuenta le pide al servidor, y la ida y vuelta a Google y GitHub.
import type { VistaMoneda } from './caja.ts';
import type { Ficha } from './cuentas.ts';
import type { Resumen } from '#lib/numeros/comun.ts';

export interface Estado {
	cuenta: Ficha | null;
	ventas: Record<string, { precio: string; /** Quién cobra. */ cobra: string; /** Todavía no se puede comprar. */ pronto: boolean }>;
	moneda: VistaMoneda;
	/** Es la cuenta de quien lleva NiniDev20: puede ver /numeros. */
	dueno?: boolean;
	puertas: { google: string | null; github: string | null; correo: boolean };
}
type Con = { cuenta: Ficha };

async function pedir<T>(accion: string, cuerpo?: unknown): Promise<T> {
	const r = await fetch(`/cuenta/api/${accion}`, cuerpo === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) }).catch(() => null);
	const j = (await r?.json().catch(() => null)) as (T & { error?: string }) | null;
	if (!r?.ok || !j) throw new Error(j?.error ?? 'No hay conexión. Prueba en un momento.');
	return j;
}

const IDA = 'nini.ida';
interface Ida { puerta: 'google' | 'github'; seña: string; busca: string }
/** Se va a la otra página. Al volver tiene que traer la misma seña, y se retoma lo que se venía a hacer. */
export function ir(puerta: 'google' | 'github', cliente: string, busca: string) {
	const seña = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('');
	sessionStorage.setItem(IDA, JSON.stringify({ puerta, seña, busca } satisfies Ida));
	const vuelta = `${location.origin}/cuenta`;
	location.href =
		puerta === 'google'
			? `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: cliente, redirect_uri: vuelta, response_type: 'id_token', scope: 'openid email profile', state: seña, nonce: seña, prompt: 'select_account' })}`
			: `https://github.com/login/oauth/authorize?${new URLSearchParams({ client_id: cliente, redirect_uri: vuelta, scope: 'user:email', state: seña })}`;
}
/** Si viene de vuelta de Google o GitHub, devuelve cómo terminar de entrar y a qué venía. */
export function vuelta(): { busca: string; entrar: () => Promise<Ficha> } | null {
	const q = new URLSearchParams(location.hash.length > 1 ? location.hash.slice(1) : location.search);
	if (!q.has('state')) return null;
	let ida: Ida | null = null;
	try {
		ida = JSON.parse(sessionStorage.getItem(IDA) ?? 'null') as Ida | null;
		sessionStorage.removeItem(IDA);
	} catch {
		// Sin memoria de la ida no se puede confiar en la vuelta.
	}
	const busca = ida?.busca ?? '';
	const entrar = async () => {
		if (q.has('error')) throw new Error('No se completó. Prueba otra vez.');
		if (!ida || q.get('state') !== ida.seña) throw new Error('Se perdió el hilo. Prueba otra vez.');
		return (await (ida.puerta === 'google' ? pedir<Con>('google', { ficha: q.get('id_token'), nonce: ida.seña }) : pedir<Con>('github', { codigo: q.get('code') }))).cuenta;
	};
	return { busca, entrar };
}

export const leer = () => pedir<Estado>('yo');
export const numeros = () => pedir<Resumen>('numeros');
export const pedirPin = async (correo: string) => (await pedir<{ correo: string }>('pin', { correo })).correo;
export const usarPin = async (correo: string, pin: string) => (await pedir<Con>('pin-listo', { correo, pin })).cuenta;
export const renombrar = async (nombre: string) => (await pedir<Con>('nombre', { nombre })).cuenta;
export const reclamar = async (juego: string, con: { clave: string } | { ficha: string }) => (await pedir<Con>('reclamar', { juego, ...con })).cuenta;
/** La página donde se paga ese juego. `con` pide a alguien que todavía está en pruebas. */
export const pagar = async (juego: string, con?: string) => (await pedir<{ url: string }>('pagar', { juego, con })).url;
export const salir = () => pedir('salir', {});
export const borrar = () => pedir('borrar', {});
/** La página donde se paga un paquete de ninarios. */
export const pagarNinarios = async (paquete: string, con?: string) => (await pedir<{ url: string }>('pagar', { paquete, con })).url;
