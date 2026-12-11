/** Una letra que aparece en la consola de una escena y cuándo aparece. */
export interface Tecla {
	caracter: string;
	retrasoMs: number;
}

export interface OpcionesTecleo {
	/** Cuándo aparece la primera letra, desde que carga la página. */
	inicioMs?: number;
	/** Tiempo entre una letra y la siguiente. */
	pasoMs?: number;
}

/** Separa un texto en letras con un retraso creciente, para «teclearlo» solo con CSS. */
export function teclear(texto: string, { inicioMs = 0, pasoMs = 55 }: OpcionesTecleo = {}): Tecla[] {
	return [...texto].map((caracter, i) => ({ caracter, retrasoMs: inicioMs + i * pasoMs }));
}

/** Cuándo termina el tecleo: un paso después de la última letra (o el inicio, si no hay letras). */
export function duracionTecleo(
	texto: string,
	{ inicioMs = 0, pasoMs = 55 }: OpcionesTecleo = {}
): number {
	return inicioMs + [...texto].length * pasoMs;
}
