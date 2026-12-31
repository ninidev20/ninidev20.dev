/**
 * Cuántas personas juegan, sin saber quién es nadie. Lo usan todos los juegos de ninidev20.dev.
 *
 * Un juego lo carga con una etiqueta <script type="module">, ya terminada su propia carga, y usa:
 *   latido.partida('heliara');    // empezó una partida
 *   latido.gente('heliara');      // promesa: «12 jugando ahora», «340 partidas jugadas» o vacío
 *
 * Mientras se juega sale un aviso cada cinco minutos: el nombre del juego, si es el primero del día en
 * este navegador y cuántas partidas empezaron. Nada más: ni número de usuario, ni cuenta, ni galletas.
 * Quién juega ahora se sabe contando los avisos de los últimos cinco minutos. Para no contar dos veces,
 * este navegador recuerda la hora de su último aviso en cada juego; esa hora no se manda.
 *
 * Lo que recibe el servidor está en src/lib/numeros/numeros.ts y se explica en /privacidad: si algo
 * cambia aquí, cambia allá.
 */
export const CADA = 5 * 60_000;
/** Lo que recuerda este navegador, y su decisión de no contarse. Las lee también /privacidad. */
export const MEMORIA = 'nini.latido';
export const SALIDA = 'nini.no-contar';

/** El día en Panamá, que es el de la página de números. */
const dia = (t) => new Date(t - 5 * 3600_000).toISOString().slice(0, 10);
let suelta = {};
const leer = () => {
	try {
		return JSON.parse(localStorage.getItem(MEMORIA)) ?? {};
	} catch {
		return suelta;
	}
};
const guardar = (m) => {
	suelta = m;
	try {
		localStorage.setItem(MEMORIA, JSON.stringify(m));
	} catch {
		// Sin almacenamiento, vale lo que dure la pestaña.
	}
};

/** El navegador pide que no lo sigan. */
export const pideNoSeguir = () => navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
/** Quien escogió «No contarme», quien pide que no lo sigan y los robots (nuestras pruebas también) no cuentan. */
export function fuera() {
	try {
		if (localStorage.getItem(SALIDA)) return true;
	} catch {
		// Si no se puede leer, tampoco se pudo escoger.
	}
	return pideNoSeguir() || navigator.webdriver === true || /bot|crawl|spider|headless/i.test(navigator.userAgent);
}

let juego = '';
let partidas = 0;
let youtube = typeof location !== 'undefined' && new URLSearchParams(location.search).get('desde') === 'youtube';
let actividad = 0;
let turno = 0;

function enviar() {
	const t = Date.now(), m = leer(), falta = !(t - (m[juego] ?? 0) < CADA && t >= m[juego]);
	if (fuera() || m.lleno === dia(t)) return void (partidas = 0);
	if (!falta && !partidas) return;
	const nueva = falta && dia(m[juego] ?? 0) !== dia(t);
	const origen = youtube && juego === 'pumzaka' && partidas > 0;
	if (origen) youtube = false;
	const cuerpo = `${juego} ${+falta} ${+nueva} ${Math.min(partidas, 20)}${origen ? " yt" : ""}`;
	partidas = 0;
	if (falta) guardar({ ...m, [juego]: t });
	// `keepalive` llega aunque la página se esté cerrando; sin credenciales, ni la galleta de la cuenta viaja.
	fetch('/latido', { method: 'POST', body: cuerpo, keepalive: true, credentials: 'omit' })
		.then((r) => {
			// Por hoy se contó todo lo que cabe: este navegador no vuelve a avisar hasta mañana.
			if (r.status === 429) guardar({ ...leer(), lleno: dia(t) });
		})
		.catch(() => {});
}

/** Un control de consola no avisa cuando lo tocan: se mira si algo está presionado. */
const mando = () => (navigator.getGamepads?.() ?? []).some((g) => g && (g.buttons.some((b) => b.pressed) || g.axes.some((a) => Math.abs(a) > 0.3)));

function ciclo() {
	const t = Date.now(), espera = (leer()[juego] ?? 0) + CADA - t;
	if (espera <= 0 || espera > CADA) {
		if (mando()) actividad = t;
		// Una pestaña escondida o abandonada no es alguien jugando.
		if (document.visibilityState === 'visible' && t - actividad < CADA) enviar();
	}
	const falta = (leer()[juego] ?? 0) + CADA - Date.now();
	turno = setTimeout(ciclo, falta > 0 && falta <= CADA ? falta + 50 : 15_000);
}

/** Empezó una partida en este juego. */
export function partida(id) {
	if (fuera()) return;
	partidas++;
	actividad = Date.now();
	if (juego) return;
	juego = id;
	for (const e of ['pointermove', 'pointerdown', 'keydown', 'touchstart', 'wheel']) addEventListener(e, () => (actividad = Date.now()), { passive: true, capture: true });
	// Al irse se avisan las partidas que faltaban. No cuenta como alguien jugando ahora.
	document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && enviar());
	addEventListener('pagehide', enviar);
	// Unos segundos de respiro: que el arranque de la partida no compita con esto.
	turno = setTimeout(ciclo, 4000);
}

let pedido;
/** Lo que se puede mostrar en público de todos los juegos. */
export const todos = () => (pedido ??= fetch('/latido', { credentials: 'omit' }).then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
const numero = (n, idioma) => new Intl.NumberFormat(idioma === 'en' ? 'en' : 'es-PA').format(n);
/** Una línea para mostrar, o vacío si todavía no hay nada que decir. Los números son siempre los de verdad. */
export function decir(g, idioma = 'es') {
	if (g?.ahora) return idioma === 'en' ? `${numero(g.ahora, idioma)} playing now` : `${numero(g.ahora, idioma)} jugando ahora`;
	if (!g?.partidas) return '';
	const n = numero(g.partidas, idioma), una = g.partidas === 1;
	return idioma === 'en' ? `${n} ${una ? 'match' : 'matches'} played` : `${n} ${una ? 'partida jugada' : 'partidas jugadas'}`;
}
export const gente = async (id, idioma) => decir((await todos())[id], idioma);

// Para los juegos, que viajan como un guion suelto y no pueden usar import().
globalThis.latido = { partida, gente };
