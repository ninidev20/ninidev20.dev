/**
 * Los amigos de tu cuenta NiniDev20, dentro de cualquier página o juego de ninidev20.dev: avisa al momento
 * cuando un amigo te escribe algo y les dice en qué juego andas. La lista completa está en /amigos.
 *
 * Un juego lo carga con una etiqueta <script type="module">, ya terminada su propia carga, y usa:
 *   amigos.jugando('heliara');                              // este es el juego que está abierto
 *   amigos.sala({ codigo: 'ABCDE', gente: 1, caben: 6 });   // su partida con amigos; null al salir
 *   amigos.abrir();                                         // la lista, encima del juego, para invitar
 *
 * Quien no tiene lista de amigos no se conecta a nada. El servidor está en src/lib/amigos/.
 */
/** Este navegador tiene una cuenta con lista de amigos. La pone y la quita /amigos. */
export const MEMORIA = 'nini.amigos';
export function tiene() {
	try {
		return localStorage.getItem(MEMORIA) === '1';
	} catch {
		return false;
	}
}
export function marcar(si) {
	try {
		if (si) localStorage.setItem(MEMORIA, '1');
		else localStorage.removeItem(MEMORIA);
	} catch {
		// Sin almacenamiento, vale lo que dure la página.
	}
	if (si) empezar();
	else parar();
}

// ── La conexión ──
let ws;
let juego = '';
/** La partida con amigos que está abierta en esta pestaña. */
let mia = null;
let fallas = 0;
let turno = 0;
let pulso = 0;
let vivo = false;
let quieto = true;

const decir = () => ws?.readyState === 1 && ws.send(JSON.stringify({ juego, ...(mia && { sala: mia.codigo, gente: mia.gente, caben: mia.caben }) }));
function conectar() {
	clearTimeout(turno);
	if (quieto || (ws && ws.readyState < 2)) return;
	const w = (ws = new WebSocket(`${location.origin.replace(/^http/, 'ws')}/amigos/timbre`));
	let abrio = false;
	w.onopen = () => {
		abrio = vivo = true;
		// La conexión se corrió: pudo haber pasado algo mientras tanto.
		if (fallas) oir({ que: 'lista' });
		fallas = 0;
		if (juego) decir();
		clearInterval(pulso);
		// Sin esto, una conexión callada se corta sola. Lo contesta Cloudflare sin despertar al servidor.
		pulso = setInterval(() => {
			if (!vivo) return w.close();
			vivo = false;
			w.send('.');
		}, 45_000);
	};
	w.onmessage = (e) => {
		vivo = true;
		if (e.data === '.') return;
		try {
			oir(JSON.parse(e.data));
		} catch {
			// Un aviso de una versión más nueva que esta página.
		}
	};
	w.onclose = (e) => {
		if (ws !== w) return;
		clearInterval(pulso);
		ws = undefined;
		// Se cerró la sesión, o el servidor no la reconoce: no se insiste.
		if (e.code >= 4001 && e.code <= 4003) return parar();
		if (!abrio && ++fallas > 4) return parar();
		if (abrio) fallas = 1;
		if (!quieto) turno = setTimeout(conectar, Math.min(120_000, 2000 * 2 ** fallas) * (0.6 + Math.random() * 0.8));
	};
}
/** Empieza a escuchar, si este navegador tiene lista de amigos. */
export function empezar() {
	if (!tiene() || !quieto) return;
	quieto = false;
	conectar();
}
export function parar() {
	quieto = true;
	clearTimeout(turno);
	clearInterval(pulso);
	const w = ws;
	ws = undefined;
	w?.close();
	nota?.remove();
}
addEventListener('online', () => !quieto && conectar());
// Una página guardada para «atrás» se queda sin conexión.
addEventListener('pageshow', (e) => e.persisted && !quieto && conectar());

/** Este juego está abierto. Vacío: ninguno. */
export function jugando(id) {
	if (juego === id) return;
	juego = id;
	decir();
}

/** Hay una partida abierta para amigos, o cambió cuánta gente tiene. `null`: se cerró. */
export function sala(s) {
	if (s?.codigo === mia?.codigo && s?.gente === mia?.gente && s?.caben === mia?.caben) return;
	mia = s ? { codigo: s.codigo, gente: s.gente, caben: s.caben } : null;
	decir();
}

// ── Invitar ──
/** A quién iba a invitar cuando salió a abrir la partida. */
const PENDIENTE = 'nini.invita';
/** Abre un juego con una sala nueva, y al estar lista le manda la invitación. */
export function invitarA(usuario, id, ruta) {
	try {
		localStorage.setItem(PENDIENTE, JSON.stringify({ usuario, juego: id, hasta: Date.now() + 15 * 60_000 }));
	} catch {
		// Sin almacenamiento, invita desde el juego.
	}
	ir(ruta);
}
async function pendiente(partida) {
	let p;
	try {
		p = JSON.parse(localStorage.getItem(PENDIENTE) ?? 'null');
		if (!p || !mia || partida?.juego !== p.juego) return;
		localStorage.removeItem(PENDIENTE);
	} catch {
		return;
	}
	if (p.hasta < Date.now()) return;
	try {
		await pedir('invitar', { usuario: p.usuario });
		avisar(`Le mandamos la invitación a @${p.usuario}`);
	} catch (e) {
		avisar(e.message);
	}
}
/** Va a una partida. Si es del mismo juego que está abierto, hay que volver a cargarlo. */
export function ir(ruta) {
	if (!/^\/[a-z]+\/#[\w=-]+$/.test(ruta)) return;
	// Dentro del panel, la que se mueve es la página del juego.
	const l = parent.location, aqui = l.pathname === ruta.split('#')[0];
	l.href = ruta;
	if (aqui) l.reload();
}
/** Entra a la partida de una invitación. Si se llenó o ya cerró, lo dice. */
export async function unirme(usuario, id) {
	const r = await pedir('unirme', { usuario, id });
	if (r.estado === 'abierta') return ir(r.ir);
	if (r.estado === 'llena') return avisar('Esa partida ya se llenó.', [['Probar igual', () => ir(r.ir)]]);
	if (r.estado === 'vencida') return avisar(`Esa invitación ya venció. Pídele otra a @${usuario}.`);
	avisar(`Parece que @${usuario} ya cerró esa partida.`, [['Probar igual', () => ir(r.ir)]]);
}

// ── Lo que llega ──
/** Quien mira la lista escucha esto en `window`. */
const oir = (a) => {
	dispatchEvent(new CustomEvent('nini:amigos', { detail: a }));
	if (a.que === 'partida') void pendiente(a.partida);
	const mira = document.documentElement.dataset;
	// Con la lista delante basta su numerito, menos para una invitación: esa no espera.
	if (panel || (mira.amigos === 'a la vista' && (a.que !== 'invita' || mira.charla === a.usuario))) return;
	if (a.que === 'pide') avisar(`@${a.usuario} quiere ser tu amigo`, [['Aceptar', () => pedir('aceptar', { usuario: a.usuario }).then(() => avisar(`@${a.usuario} y tú ya son amigos`))], ['Ver', () => abrir()]]);
	else if (a.que === 'acepta') avisar(`@${a.usuario} y tú ya son amigos`);
	else if (a.que === 'invita') avisar(`@${a.usuario} te invita a jugar ${a.juego[0].toUpperCase()}${a.juego.slice(1)}`, [['Unirme', () => unirme(a.usuario, a.id)]], 20_000);
	else if (a.que === 'mensaje' && !a.callado) avisar(`@${a.usuario}: ${a.texto.length > 90 ? `${a.texto.slice(0, 88)}…` : a.texto}`, [['Responder', () => abrir(`#con-${a.usuario}`)]], 7000);
};
export async function pedir(accion, cuerpo) {
	const r = await fetch(`/amigos/api/${accion}`, cuerpo === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo), keepalive: true }).catch(() => null);
	const j = await r?.json().catch(() => null);
	if (r?.status === 401) marcar(false);
	if (!r?.ok || !j) throw new Error(j?.error ?? 'No hay conexión. Prueba en un momento.');
	return j;
}

// ── Lo que se ve encima del juego ──
/** En su propia raíz: ni los estilos del juego lo tocan, ni él toca los del juego. */
let raiz;
let nota;
let panel;
const ESTILO = `
:host { all: initial; }
* { box-sizing: border-box; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }
[popover] { border: 0; margin: 0; padding: 0; color: #fff; }
.nota { inset: max(10px, env(safe-area-inset-top)) auto auto 50%; translate: -50% 0; width: min(25rem, calc(100vw - 20px)); padding: 12px 14px; background: #242038; border: 1px solid #8b5cf6; border-radius: 12px; box-shadow: 0 10px 30px #0009; }
.nota p { margin: 0; font-size: 16px; line-height: 1.35; font-weight: 600; overflow-wrap: anywhere; }
.fila { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
button { min-height: 44px; padding: 0 16px; border: 1px solid #6a587e; border-radius: 999px; background: #151023; color: #fff; font-size: 15px; font-weight: 700; cursor: pointer; }
.fila button:first-child { background: #8b5cf6; border-color: #8b5cf6; }
button:focus-visible { outline: 3px solid #c4b5fd; outline-offset: 2px; }
.panel { inset: 0 0 0 auto; width: min(27rem, 100vw); height: 100dvh; max-height: none; background: #050110; box-shadow: 0 0 0 100vmax #05011099; }
.panel iframe { display: block; width: 100%; height: 100%; border: 0; background: #050110; }
.panel button { position: absolute; right: max(10px, env(safe-area-inset-right)); top: max(10px, env(safe-area-inset-top)); width: 44px; padding: 0; font-size: 20px; }
@media (prefers-reduced-motion: no-preference) { .nota { animation: entra .25s ease-out; } @keyframes entra { from { opacity: 0; transform: translateY(-14px); } } }
`;
function poner(clase, hijos) {
	if (!raiz) {
		const casa = document.createElement('div');
		raiz = casa.attachShadow({ mode: 'open' });
		const s = document.createElement('style');
		s.textContent = ESTILO;
		raiz.append(s);
		(document.body ?? document.documentElement).append(casa);
	}
	const e = document.createElement('div');
	e.className = clase;
	// Como popover queda por encima de todo, también de un juego en pantalla completa.
	e.popover = 'manual';
	// Lo que se toca o se escribe aquí no le llega al juego.
	for (const t of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'touchstart', 'touchend', 'wheel', 'keydown', 'keyup']) e.addEventListener(t, (x) => x.stopPropagation());
	e.append(...hijos);
	raiz.append(e);
	e.showPopover();
	return e;
}
function boton(texto, al) {
	const b = document.createElement('button');
	b.type = 'button';
	b.textContent = texto;
	b.onclick = al;
	return b;
}
/** Un aviso corto arriba. Con botones espera un poco más. */
export function avisar(texto, botones = [], dura = botones.length ? 12_000 : 5000) {
	nota?.remove();
	const p = document.createElement('p');
	p.textContent = texto;
	p.setAttribute('role', 'status');
	const fila = document.createElement('div');
	fila.className = 'fila';
	const n = (nota = poner('nota', botones.length ? [p, fila] : [p]));
	const quitar = () => n.remove();
	fila.append(
		...botones.map(([t, al]) =>
			boton(t, async () => {
				quitar();
				try {
					await al();
				} catch (e) {
					avisar(e.message);
				}
			})
		)
	);
	if (botones.length) fila.append(boton('Ahora no', quitar));
	setTimeout(quitar, dura);
}

/** La lista encima del juego, sin salirse de él. */
export function abrir(que = '') {
	if (panel) return;
	nota?.remove();
	document.exitPointerLock?.();
	const antes = document.activeElement;
	const f = document.createElement('iframe');
	f.src = `/amigos/panel${que}`;
	f.title = 'Tus amigos';
	const p = (panel = poner('panel', [f, Object.assign(boton('✕', () => cerrar()), { ariaLabel: 'Cerrar' })]));
	f.onload = () => {
		f.contentWindow.focus();
		f.contentWindow.addEventListener('keydown', (e) => e.key === 'Escape' && !e.defaultPrevented && cerrar());
	};
	const cerrar = () => {
		p.remove();
		panel = undefined;
		antes?.focus?.();
		// Acaba de hacer su lista ahí adentro.
		empezar();
	};
	panel.cerrar = cerrar;
}
export const cerrar = () => panel?.cerrar();

// Para los juegos, que viajan como un guion suelto y no pueden usar import().
globalThis.amigos = { jugando, sala, abrir, cerrar, tiene, ir, invitarA, unirme };
empezar();
