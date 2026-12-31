// Lo que usan a la vez el servidor y las páginas /numeros y /privacidad.
/** Desde cuántas personas se dice en público «jugando ahora». Con menos, salen las partidas jugadas. */
export const MINIMO = 5;
/** Los días que muestra /numeros. */
export const DIAS = 30;
/** Dónde recuerda el navegador que no quiere contarse. La misma de static/latido.js (hay prueba). */
export const SALIDA = 'nini.no-contar';

/** El día en Panamá, que no cambia de hora. */
export const diaDe = (t: number) => new Date(t - 5 * 3600_000).toISOString().slice(0, 10);
/** Los últimos días hasta hoy, del más viejo al más nuevo. */
export const ultimosDias = (hoy: string, cuantos: number) => Array.from({ length: cuantos }, (_, i) => new Date(Date.parse(hoy) - (cuantos - 1 - i) * 86_400_000).toISOString().slice(0, 10));

/** Lo que ve cualquiera. Lo que no está, no se dice. */
export type Publico = Record<string, { ahora?: number; partidas?: number; /** Likes. */ gustos?: number }>;
export interface Dia {
	dia: string;
	juego: string;
	personas: number;
	partidas: number;
}
/** Lo que solo ve el dueño, en /numeros. */
export interface Resumen {
	hoy: string;
	juegos: { id: string; nombre: string; ahora: number; partidas: number; desde: string | null }[];
	dias: Dia[];
	avisos: number;
	youtube?: number;
	tope: number;
}
