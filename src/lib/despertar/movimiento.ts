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

/**
 * Fotogramas para recorrer una curva de principio a fin.
 * `punto(d)` da la posición a la distancia d (en SVG, getPointAtLength).
 * La zancada levanta la figura en las poses intermedias y la deja quieta al final.
 */
export function fotogramasDeCurva(
	largo: number,
	tramos: number,
	punto: (d: number) => { x: number; y: number },
	zancada = 3
): Keyframe[] {
	return Array.from({ length: tramos + 1 }, (_, i) => {
		const { x, y } = punto((i * largo) / tramos);
		const alza = i > 0 && i < tramos && i % 2 === 1 ? zancada : 0;
		return { transform: `translate(${round(x)}px, ${round(y - alza)}px)` };
	});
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

/* ---------- Los cuatro gestos del guion ---------- */

/** 01 · Myria: los bloques bajan 32 px y encajan de atrás hacia delante. */
export const cubosQueCaen: Gesto = (pieza) => {
	const cubos = [...pieza.querySelectorAll('[data-cubo]')];
	const r = retrasos(cubos.length, 42);
	return cubos.map((c, i) =>
		animar(c, [{ transform: 'translateY(-32px)', opacity: 0.15 }, { transform: 'none', opacity: 1 }], 350, r[i])
	);
};

/** 02 · ESSIA/Eidos: marco → barra → foto y texto → botón, trazo a trazo. */
export const trazos: Gesto = (pieza) => {
	const lineas = [...pieza.querySelectorAll('[data-trazo]')];
	const r = retrasos(lineas.length, 45);
	const animaciones = lineas.map((l, i) =>
		animar(l, [{ strokeDasharray: '1', strokeDashoffset: 1 }, { strokeDasharray: '1', strokeDashoffset: 0 }], 480, r[i])
	);
	const fin = (r.at(-1) ?? 0) + 300;
	for (const relleno of pieza.querySelectorAll('[data-relleno]')) {
		animaciones.push(animar(relleno, [{ opacity: 0 }, { opacity: 1 }], 240, fin));
	}
	return animaciones;
};

/** 03 · Kinetra: la figura recorre la curva en una pasada (~980 ms) y se detiene. */
export const recorrido: Gesto = (pieza) => {
	const curva = pieza.querySelector<SVGPathElement>('[data-curva]');
	const figura = pieza.querySelector('[data-figura]');
	if (!curva || !figura) return [];
	const largo = curva.getTotalLength();
	return [animar(figura, fotogramasDeCurva(largo, 20, (d) => curva.getPointAtLength(d)), 980)];
};

/** 04 · Juegos: las tarjetas llegan en cascada, sin cambiar de orden. */
export const cascada: Gesto = (pieza) => {
	const tarjetas = [...pieza.querySelectorAll('[data-tarjeta]:not([hidden])')];
	const r = retrasos(tarjetas.length, 42);
	return tarjetas.map((t, i) =>
		animar(t, [{ transform: 'translateY(13px)', opacity: 0.62 }, { transform: 'none', opacity: 1 }], 340, r[i])
	);
};
