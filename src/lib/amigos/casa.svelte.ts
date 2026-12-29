// La lista de amigos de quien mira la página, al día con lo que avisa el timbre (static/amigos.js).
import type { Aviso, Motivo, Todo } from './comun.ts';

interface Timbre {
	marcar(si: boolean): void;
	pedir<T>(accion: string, cuerpo?: unknown): Promise<T>;
}
let timbre: Promise<Timbre> | undefined;
/** El mismo archivo que usan los juegos: una sola conexión por página. */
const traer = () => (timbre ??= import(/* @vite-ignore */ `${location.origin}/amigos.js`) as Promise<Timbre>);

export const casa = $state<{ todo: Todo | null; /** No ha entrado a su cuenta. */ fuera: boolean; falla: string; aviso: string; ocupado: boolean }>({ todo: null, fuera: false, falla: '', aviso: '', ocupado: false });

function poner(t: Todo) {
	casa.todo = t;
	casa.fuera = false;
	void traer().then((m) => m.marcar(!!t.yo));
}
export async function leer() {
	try {
		poner(await (await traer()).pedir<Todo>('todo'));
	} catch (e) {
		// Con la sesión cerrada, pedir() ya soltó la marca de este navegador.
		casa.fuera = (e as Error).message.startsWith('Entra a tu cuenta');
		if (casa.fuera) casa.todo = null;
		else if (!casa.todo) casa.falla = (e as Error).message;
	}
}
/** Hace algo y deja la lista al día. Devuelve si se pudo; si no, `casa.falla` dice por qué. */
export async function hacer(accion: string, cuerpo: unknown = {}, aviso = '') {
	if (casa.ocupado) return false;
	casa.ocupado = true;
	casa.falla = casa.aviso = '';
	try {
		const r = await (await traer()).pedir<{ todo: Todo; usuario?: string; ya?: boolean }>(accion, cuerpo);
		poner(r.todo);
		casa.aviso = accion === 'pedir' ? (r.ya ? `@${r.usuario} y tú ya son amigos.` : `Solicitud enviada a @${r.usuario}. Te avisamos cuando acepte.`) : aviso;
		return true;
	} catch (e) {
		casa.falla = (e as Error).message;
		return false;
	} finally {
		casa.ocupado = false;
	}
}
export const reportar = (usuario: string, motivo: Motivo, nota: string, bloquear: boolean) =>
	hacer('reportar', { usuario, motivo, nota, bloquear }, bloquear ? `Gracias. Lo vamos a revisar. @${usuario} ya no puede escribirte ni encontrarte.` : 'Gracias. Lo vamos a revisar.');
export const deEnlace = async (de: string) => (await (await traer()).pedir<{ usuario: string }>(`enlace?de=${encodeURIComponent(de)}`)).usuario;

/** Escucha mientras la lista está a la vista. Devuelve cómo dejar de hacerlo. */
export function escuchar() {
	let espera: ReturnType<typeof setTimeout> | undefined;
	const oir = (e: Event) => {
		const a = (e as CustomEvent<Aviso>).detail;
		if (a.que === 'estado') {
			const x = casa.todo?.amigos.find((x) => x.usuario === a.usuario);
			if (x) return void Object.assign(x, { conectado: a.conectado, juego: a.juego });
		}
		// Varios avisos seguidos se leen de una vez.
		clearTimeout(espera);
		espera = setTimeout(leer, 250);
	};
	addEventListener('nini:amigos', oir);
	// Aquí lo que llega se ve en la lista: no hace falta el aviso de arriba.
	document.documentElement.dataset.amigos = 'a la vista';
	return () => {
		clearTimeout(espera);
		removeEventListener('nini:amigos', oir);
		delete document.documentElement.dataset.amigos;
	};
}
