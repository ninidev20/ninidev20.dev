// La lista de amigos de quien mira la página, al día con lo que avisa el timbre (static/amigos.js).
import type { Aviso, Conversacion, Mensaje, Motivo, Todo } from './comun.ts';
import { SALAS } from './salas.ts';

interface Timbre {
	marcar(si: boolean): void;
	pedir<T>(accion: string, cuerpo?: unknown): Promise<T>;
	invitarA(usuario: string, juego: string, ruta: string): void;
	unirme(usuario: string, id: number): Promise<void>;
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
/** Se cerró la sesión: este navegador deja de escuchar. */
export function olvidar() {
	casa.todo = null;
	void traer().then((m) => m.marcar(false));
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
// ── Lo que se manda con un amigo ──
export const charla = $state<{ con: string; mensajes: Mensaje[] | null; chat: boolean }>({ con: '', mensajes: null, chat: false });
export async function abrirCharla(usuario: string) {
	if (charla.con !== usuario) Object.assign(charla, { con: usuario, mensajes: null });
	try {
		const m = await (await traer()).pedir<Conversacion>(`conversacion?con=${usuario}`);
		if (charla.con !== usuario) return;
		charla.mensajes = m.mensajes;
		charla.chat = m.chat;
		await verCharla();
	} catch (e) {
		casa.falla = (e as Error).message;
	}
}
/** Pone un mensaje en su sitio, una sola vez: también llega por la otra pestaña. */
function sumar(con: string, m: Mensaje) {
	if (charla.con !== con || !charla.mensajes || charla.mensajes.some((x) => x.id === m.id)) return;
	charla.mensajes.push(m);
	charla.mensajes.sort((a, b) => a.id - b.id);
}
/** Devuelve si se pudo; si no, `casa.falla` dice por qué y lo escrito sigue en su caja. */
export async function escribir(usuario: string, texto: string) {
	casa.falla = '';
	try {
		const m = await (await traer()).pedir<{ id: number; texto: string }>('escribir', { usuario, texto });
		sumar(usuario, { ...m, mio: true });
		return true;
	} catch (e) {
		casa.falla = (e as Error).message;
		return false;
	}
}
let viendo: ReturnType<typeof setTimeout> | undefined;
let visto: { usuario: string; id: number } | undefined;
/** Avisa ya lo que estaba por avisarse: también si se va de la página enseguida. */
async function avisarVisto() {
	clearTimeout(viendo);
	const v = visto;
	visto = undefined;
	if (v) await (await traer()).pedir('visto', v).catch(() => {});
}
/** Lo que está a la vista queda visto, y deja de contar como nuevo. */
async function verCharla() {
	const a = casa.todo?.amigos.find((x) => x.usuario === charla.con), id = charla.mensajes?.at(-1)?.id;
	if (!a?.nuevos || !id || document.visibilityState !== 'visible') return;
	a.nuevos = 0;
	// Varios seguidos se marcan de una vez.
	if (visto && visto.usuario !== charla.con) void avisarVisto();
	visto = { usuario: charla.con, id };
	clearTimeout(viendo);
	viendo = setTimeout(avisarVisto, 1200);
}
export async function invitar(usuario: string) {
	if (await hacer('invitar', { usuario }, `Le mandamos la invitación a @${usuario}.`)) await abrirCharla(usuario);
}
export const invitarA = async (usuario: string, juego: string) => (await traer()).invitarA(usuario, juego, SALAS[juego].nueva);
export async function unirme(usuario: string, id: number) {
	casa.falla = '';
	try {
		await (await traer()).unirme(usuario, id);
	} catch (e) {
		casa.falla = (e as Error).message;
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
		if (a.que === 'mio') return sumar(a.usuario, { id: a.id, mio: true, texto: a.texto });
		if (a.que === 'mensaje') {
			const x = casa.todo?.amigos.find((x) => x.usuario === a.usuario);
			if (x) x.nuevos++;
			sumar(a.usuario, { id: a.id, mio: false, texto: a.texto });
			return void verCharla();
		}
		if (a.que === 'partida' && casa.todo?.yo) return void (casa.todo.yo.partida = a.partida);
		// Varios avisos seguidos se leen de una vez.
		clearTimeout(espera);
		espera = setTimeout(async () => {
			await leer();
			if (charla.con) await abrirCharla(charla.con);
		}, 250);
	};
	const volver = () => void verCharla();
	document.addEventListener('visibilitychange', volver);
	addEventListener('pagehide', avisarVisto);
	addEventListener('nini:amigos', oir);
	// Aquí lo que llega se ve en la lista: no hace falta el aviso de arriba.
	document.documentElement.dataset.amigos = 'a la vista';
	return () => {
		clearTimeout(espera);
		removeEventListener('nini:amigos', oir);
		document.removeEventListener('visibilitychange', volver);
		removeEventListener('pagehide', avisarVisto);
		void avisarVisto();
		charla.con = '';
		delete document.documentElement.dataset.amigos;
	};
}
