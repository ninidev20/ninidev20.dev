// Lo que la página de la cuenta le pide al servidor, y la llave del aparato.
import { browserSupportsWebAuthn, startAuthentication, startRegistration } from '@simplewebauthn/browser';
import type { Ficha } from './cuentas.ts';

export interface Estado {
	cuenta: Ficha | null;
	ventas: Record<string, { precio: string }>;
}
export const hayLlaves = () => browserSupportsWebAuthn();

async function pedir<T>(accion: string, cuerpo?: unknown): Promise<T> {
	const r = await fetch(`/cuenta/api/${accion}`, cuerpo === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) }).catch(() => null);
	const j = (await r?.json().catch(() => null)) as (T & { error?: string }) | null;
	if (!r?.ok || !j) throw new Error(j?.error ?? 'No hay conexión. Prueba en un momento.');
	return j;
}
/** Los errores del navegador vienen en inglés y no dicen qué hacer. */
async function conLlave<T>(que: () => Promise<T>): Promise<T> {
	try {
		return await que();
	} catch (e) {
		const n = (e as Error).name;
		if (n === 'NotAllowedError' || n === 'AbortError') throw new Error('No se completó. Prueba otra vez.');
		if (n === 'InvalidStateError') throw new Error('Este aparato ya tiene una llave de tu cuenta.');
		if (n === 'NotSupportedError' || n === 'SecurityError') throw new Error('Este navegador no pudo usar una llave. Prueba con otro o usa un código.');
		throw e;
	}
}
type Con = { cuenta: Ficha };

export const leer = () => pedir<Estado>('yo');
export const crear = async (nombre: string) => {
	const optionsJSON = await pedir<never>('crear', { nombre });
	const respuesta = await conLlave(() => startRegistration({ optionsJSON }));
	return (await pedir<Con>('crear-listo', { respuesta })).cuenta;
};
export const entrar = async () => {
	const optionsJSON = await pedir<never>('entrar', {});
	const respuesta = await conLlave(() => startAuthentication({ optionsJSON }));
	return (await pedir<Con>('entrar-listo', { respuesta })).cuenta;
};
export const agregarLlave = async () => {
	const optionsJSON = await pedir<never>('llave', {});
	const respuesta = await conLlave(() => startRegistration({ optionsJSON }));
	return (await pedir<Con>('llave-lista', { respuesta })).cuenta;
};
export const usarCodigo = async (codigo: string) => (await pedir<Con>('usar-codigo', { codigo })).cuenta;
export const darCodigo = async () => (await pedir<{ codigo: string }>('codigo', {})).codigo;
export const reclamar = async (juego: string, con: { clave: string } | { ficha: string }) => (await pedir<Con>('reclamar', { juego, ...con })).cuenta;
export const salir = () => pedir('salir', {});
export const borrar = () => pedir('borrar', {});
