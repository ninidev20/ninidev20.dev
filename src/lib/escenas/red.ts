/**
 * La red de la escena 4 («Nadie se queda fuera»): píxeles morados sueltos que
 * se acercan y se conectan hasta formar una comunidad.
 *
 * Cada nodo tiene su sitio final (`x`, `y`, en unidades del lienzo) y de dónde
 * llega (`dx`, `dy`: desplazamiento inicial respecto a su sitio).
 */
export interface Punto {
	x: number;
	y: number;
}

export interface Nodo extends Punto {
	dx: number;
	dy: number;
	/** 0 = el violeta más brillante de Nini … 4 = el más profundo. */
	tono: 0 | 1 | 2 | 3 | 4;
}

export const LIENZO = { ancho: 400, alto: 260 } as const;

export const NODOS: readonly Nodo[] = [
	{ x: 200, y: 130, dx: 0, dy: 90, tono: 0 },
	{ x: 118, y: 78, dx: -120, dy: -90, tono: 1 },
	{ x: 282, y: 72, dx: 130, dy: -100, tono: 2 },
	{ x: 334, y: 150, dx: 160, dy: 20, tono: 1 },
	{ x: 268, y: 212, dx: 110, dy: 120, tono: 3 },
	{ x: 136, y: 204, dx: -110, dy: 110, tono: 2 },
	{ x: 58, y: 140, dx: -150, dy: 10, tono: 4 },
	{ x: 200, y: 38, dx: -30, dy: -130, tono: 3 },
	{ x: 360, y: 232, dx: 150, dy: 110, tono: 4 },
	{ x: 44, y: 56, dx: -130, dy: -120, tono: 0 }
];

/**
 * Une cada punto con sus `vecinos` más cercanos. Devuelve pares `[a, b]` con
 * `a < b`, sin repetir, en orden.
 */
export function aristas(puntos: readonly Punto[], vecinos = 2): [number, number][] {
	const pares = new Set<string>();
	puntos.forEach((p, i) => {
		puntos
			.map((q, j) => ({ j, d: Math.hypot(p.x - q.x, p.y - q.y) }))
			.filter(({ j }) => j !== i)
			.sort((a, b) => a.d - b.d || a.j - b.j)
			.slice(0, vecinos)
			.forEach(({ j }) => pares.add(i < j ? `${i}-${j}` : `${j}-${i}`));
	});
	return [...pares]
		.map((par) => par.split('-').map(Number) as [number, number])
		.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

/** ¿Se puede llegar de cualquier nodo a cualquier otro siguiendo las aristas? */
export function conectada(cantidad: number, pares: readonly [number, number][]): boolean {
	if (cantidad === 0) return true;
	const vecinos = Array.from({ length: cantidad }, () => [] as number[]);
	for (const [a, b] of pares) {
		vecinos[a].push(b);
		vecinos[b].push(a);
	}
	const vistos = new Set([0]);
	const pendientes = [0];
	while (pendientes.length) {
		for (const v of vecinos[pendientes.pop()!]) {
			if (!vistos.has(v)) {
				vistos.add(v);
				pendientes.push(v);
			}
		}
	}
	return vistos.size === cantidad;
}
