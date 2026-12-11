/**
 * Lectura mínima de CSS para comprobar en los tests las reglas de animación de la spec.
 * No es un parser completo: le basta con llaves, comentarios y comillas.
 */

export interface Keyframes {
	nombre: string;
	propiedades: string[];
}

export interface Animacion {
	/** `animation`, `animation-timeline`, `animation-range`… */
	propiedad: string;
	/** Reglas @ que la envuelven, de fuera hacia dentro (sin selectores). */
	contexto: string[];
}

export interface AnalisisCss {
	keyframes: Keyframes[];
	animaciones: Animacion[];
}

/** El CSS de un archivo: entero si es .css; el de sus bloques <style> si es .svelte. */
export function cssDe(fuente: string, ruta: string): string {
	if (ruta.endsWith('.css')) return fuente;
	return [...fuente.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
}

const espacios = (s: string) => s.replace(/\s+/g, ' ').trim();

export function analizarCss(css: string): AnalisisCss {
	const limpio = css
		.replace(/\/\*[\s\S]*?\*\//g, '')
		.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""');

	const keyframes: Keyframes[] = [];
	const animaciones: Animacion[] = [];
	const pila: string[] = [];
	let tramo = '';

	const declaracion = (texto: string) => {
		const i = texto.indexOf(':');
		if (i < 0) return;
		const propiedad = texto.slice(0, i).trim().toLowerCase();
		if (!propiedad || pila.length === 0) return;

		const k = pila.findIndex((p) => /^@(-webkit-)?keyframes\b/.test(p));
		if (k >= 0) {
			const actual = keyframes[keyframes.length - 1];
			if (!actual.propiedades.includes(propiedad)) actual.propiedades.push(propiedad);
			actual.propiedades.sort();
			return;
		}
		if (propiedad.startsWith('animation')) {
			animaciones.push({ propiedad, contexto: pila.filter((p) => p.startsWith('@')) });
		}
	};

	for (const c of limpio) {
		if (c === '{') {
			const prelude = espacios(tramo);
			pila.push(prelude);
			const m = prelude.match(/^@(?:-webkit-)?keyframes\s+([\w-]+)/);
			if (m) keyframes.push({ nombre: m[1], propiedades: [] });
			tramo = '';
		} else if (c === '}') {
			declaracion(tramo);
			pila.pop();
			tramo = '';
		} else if (c === ';') {
			declaracion(tramo);
			tramo = '';
		} else {
			tramo += c;
		}
	}

	return { keyframes, animaciones };
}
