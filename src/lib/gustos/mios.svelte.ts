// Los likes y favoritos de quien mira la página. Sin cuenta viven en este navegador; con cuenta, en ella, y
// aquí queda una copia para que la página abra ya ordenada.
import { SvelteMap } from 'svelte/reactivity';
import type { Mios } from './gustos.ts';

const CLAVE = 'nini.gustos';
interface Guardado extends Mios {
	/** Lo escoge este aparato al azar con su primer like: así cuenta una sola vez y se puede quitar. */
	marca?: string;
	/** Las listas son las de una cuenta, no las de este aparato. */
	cuenta?: boolean;
}
const vacio = (): Guardado => ({ gustos: [], favoritos: [] });

export const mio = $state<Guardado>(vacio());
/** Los likes de cada juego, como los dio el servidor. */
export const likes = new SvelteMap<string, number>();

let leido = false;
/** Lo que recuerda este navegador. No le pregunta nada al servidor. */
export function recordar() {
	if (leido) return mio;
	leido = true;
	try {
		const g = JSON.parse(localStorage.getItem(CLAVE) ?? '{}') as Partial<Guardado>;
		const lista = (x: unknown) => (Array.isArray(x) ? x.filter((y) => typeof y === 'string') : []);
		Object.assign(mio, { gustos: lista(g.gustos), favoritos: lista(g.favoritos), marca: g.marca, cuenta: g.cuenta });
	} catch {
		// Sin memoria del navegador, vale lo que dure la página.
	}
	return mio;
}
function guardar(x: Partial<Guardado>) {
	recordar();
	Object.assign(mio, x);
	try {
		localStorage.setItem(CLAVE, JSON.stringify(mio));
	} catch {
		// Igual que al leer.
	}
}

async function pedir<T>(accion: string, cuerpo?: unknown): Promise<T> {
	const r = await fetch(`/cuenta/api/${accion}`, cuerpo === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) }).catch(() => null);
	const j = (await r?.json().catch(() => null)) as (T & { error?: string }) | null;
	if (r?.status === 401) olvidar();
	if (!r?.ok || !j) throw new Error(j?.error ?? 'No hay conexión. Prueba en un momento.');
	return j;
}

/** Al salir de la cuenta, lo suyo se queda en ella y no en este navegador. La marca sigue: es del aparato. */
export function olvidar() {
	recordar();
	if (mio.cuenta) guardar({ ...vacio(), cuenta: false });
}
/** Hay una cuenta abierta: la primera vez se le pasa lo que este aparato ya tenía. */
export async function entrar() {
	recordar();
	const { gustos, favoritos, marca } = mio;
	const m = await (mio.cuenta || !(gustos.length + favoritos.length) ? pedir<Mios>('mios') : pedir<Mios>('juntar', { gustos, favoritos, marca }));
	guardar({ gustos: m.gustos, favoritos: m.favoritos, cuenta: true });
}

let abierto: Promise<unknown> | undefined;
/** Trae los totales, y lo de la cuenta si este navegador tiene una abierta. Una vez por página. */
export function abrir() {
	recordar();
	return (abierto ??= Promise.allSettled([
		import(/* @vite-ignore */ `${location.origin}/latido.js`)
			.then((m) => m.todos() as Promise<Record<string, { gustos?: number }>>)
			.then((t) => {
				for (const [id, g] of Object.entries(t)) if (!likes.has(id)) likes.set(id, g.gustos ?? 0);
			}),
		...(mio.cuenta ? [entrar()] : [])
	]));
}

const con = (l: string[], id: string, si: boolean) => (si ? [...l.filter((x) => x !== id), id] : l.filter((x) => x !== id));
/** El total que se muestra. El del servidor puede ir un minuto atrasado: si es tuyo, por lo menos hay uno. */
export const cuantos = (id: string) => Math.max(likes.get(id) ?? 0, mio.gustos.includes(id) ? 1 : 0);

export async function darLike(id: string) {
	recordar();
	const si = !mio.gustos.includes(id), antes = likes.get(id) ?? 0;
	const marca = mio.marca ?? [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
	guardar({ marca, gustos: con(mio.gustos, id, si) });
	likes.set(id, Math.max(0, antes + (si ? 1 : -1)));
	try {
		const r = await pedir<{ n: number; cuenta: boolean }>('gusto', { juego: id, si, marca });
		likes.set(id, r.n);
		// Había una cuenta abierta y este navegador no lo sabía.
		if (r.cuenta && !mio.cuenta) await entrar();
	} catch (e) {
		guardar({ gustos: con(mio.gustos, id, !si) });
		likes.set(id, antes);
		throw e;
	}
}
export async function marcarFavorito(id: string) {
	recordar();
	const si = !mio.favoritos.includes(id);
	guardar({ favoritos: con(mio.favoritos, id, si) });
	if (!mio.cuenta) return;
	try {
		await pedir('favorito', { juego: id, si });
	} catch (e) {
		// Si la cuenta se cerró, el favorito se queda en este navegador.
		if (!mio.cuenta) return guardar({ favoritos: con(mio.favoritos, id, si) });
		guardar({ favoritos: con(mio.favoritos, id, !si) });
		throw e;
	}
}

/** Los favoritos primero, y cada grupo en el orden que traía. */
export const favoritosPrimero = <T extends { id: string }>(l: readonly T[], favoritos: readonly string[]) => [...l.filter((x) => favoritos.includes(x.id)), ...l.filter((x) => !favoritos.includes(x.id))];
