/**
 * Movimiento de la portada «Despertar» (guion de Arais, 2026-12-17).
 *
 * Regla de oro: el HTML ya trae el estado final. Cada gesto solo lo reproduce
 * una vez, cuando la pieza entra en pantalla. Sin JavaScript, con movimiento
 * reducido o si algo falla, la página se ve terminada y se entiende igual.
 *
 * Un solo IntersectionObserver para toda la página; nada lee el layout en cada
 * fotograma ni escucha el scroll. Usa la Web Animations API del navegador: sin
 * librerías de animación.
 */

/** Curva compartida por todas las demostraciones (salida suave, sin rebote). */
export const SUAVE = 'cubic-bezier(.2,.75,.25,1)';

/** Cuánto de la pieza debe verse para dispararla (~20 %, como en el guion). */
export const UMBRAL = 0.21;

/** Un gesto recibe la pieza y devuelve las animaciones que lanzó. */
export type Gesto = (pieza: Element) => Animation[];

/** Retraso de cada elemento de una cascada: 0, paso, 2·paso… */
export function retrasos(cuantos: number, pasoMs: number): number[] {
	return Array.from({ length: cuantos }, (_, i) => i * pasoMs);
}

/** Cuánto se movió algo entre dos medidas (FLIP). Null si no se movió. */
export function desplazamiento(
	antes: { left: number; top: number },
	despues: { left: number; top: number }
): { x: number; y: number } | null {
	const x = round(antes.left - despues.left);
	const y = round(antes.top - despues.top);
	return x === 0 && y === 0 ? null : { x, y };
}

function round(n: number) {
	return Math.round(n * 100) / 100;
}

export function movimientoReducido(): boolean {
	return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Anima un elemento hacia su estado final; mientras espera su turno, muestra el primer fotograma. */
export function animar(el: Element, fotogramas: Keyframe[], ms: number, retrasoMs = 0): Animation {
	return el.animate(fotogramas, { duration: ms, delay: retrasoMs, easing: SUAVE, fill: 'backwards' });
}

let observador: IntersectionObserver | undefined;
/** Piezas a la espera; `vista` dice si ya se revisó dónde estaban al empezar. */
const esperando = new Map<Element, { disparar: () => void; vista: boolean }>();

function observar(pieza: Element, disparar: () => void) {
	observador ??= new IntersectionObserver(
		(entradas) => {
			for (const e of entradas) {
				const espera = esperando.get(e.target);
				if (!espera) continue;
				const primera = !espera.vista;
				espera.vista = true;
				// Lo que ya estaba en pantalla al cargar se leyó terminado: no se repite.
				if (primera && e.intersectionRatio > 0) {
					dejarDeObservar(e.target);
					continue;
				}
				if (e.intersectionRatio < UMBRAL) continue;
				dejarDeObservar(e.target);
				espera.disparar();
			}
		},
		{ threshold: [0, UMBRAL] }
	);
	esperando.set(pieza, { disparar, vista: false });
	observador.observe(pieza);
}

function dejarDeObservar(pieza: Element) {
	esperando.delete(pieza);
	observador?.unobserve(pieza);
	if (esperando.size === 0) {
		observador?.disconnect();
		observador = undefined;
	}
}

/**
 * Adjunto de Svelte ({@attach alEntrar(gesto)}): reproduce el gesto una vez al
 * entrar en pantalla. Al salir de la página, o si la persona activa el
 * movimiento reducido, cancela todo y deja el estado final.
 */
export function alEntrar(gesto: Gesto) {
	return (pieza: Element) => {
		if (typeof IntersectionObserver === 'undefined' || movimientoReducido()) return;
		let animaciones: Animation[] = [];
		const consulta = matchMedia('(prefers-reduced-motion: reduce)');
		const parar = () => {
			for (const a of animaciones) a.cancel();
			animaciones = [];
			dejarDeObservar(pieza);
		};
		const alCambiar = () => consulta.matches && parar();
		consulta.addEventListener('change', alCambiar);
		observar(pieza, () => {
			try {
				animaciones = gesto(pieza);
			} catch {
				// Si un navegador no puede, la pieza ya está en su estado final.
			}
		});
		return () => {
			consulta.removeEventListener('change', alCambiar);
			parar();
		};
	};
}

/* ---------- Gesto de las tarjetas ---------- */

/** 04 · Juegos: las tarjetas llegan en cascada, sin cambiar de orden. */
export const cascada: Gesto = (pieza) => {
	const tarjetas = [...pieza.querySelectorAll('[data-tarjeta]:not([hidden])')];
	const r = retrasos(tarjetas.length, 42);
	return tarjetas.map((t, i) =>
		animar(t, [{ transform: 'translateY(13px)', opacity: 0.62 }, { transform: 'none', opacity: 1 }], 340, r[i])
	);
};
