// Lo que comparten la página, el servidor y el timbre de los amigos.

/** Un amigo como lo ve quien lo agregó. De su cuenta no sale nada más: ni correo, ni nombre, ni número interno. */
export interface Amigo {
	usuario: string;
	conectado: boolean;
	/** El juego que tiene abierto. De la sala no se dice nada. */
	juego: string | null;
	callado: boolean;
}
export interface Yo {
	usuario: string;
	/** Lo que va después de /amigos#de- para que lo agreguen. */
	enlace: string;
	/** Aparece desconectado para todos. */
	oculto: boolean;
}
export interface Todo {
	/** `null`: tiene cuenta y todavía no escoge su usuario. */
	yo: Yo | null;
	amigos: Amigo[];
	/** Quieren ser sus amigos. */
	llegan: string[];
	/** Esperan respuesta. */
	mandadas: string[];
	bloqueados: string[];
}

/** Lo que el timbre le dice a un navegador conectado. */
export type Aviso =
	| { que: 'estado'; usuario: string; conectado: boolean; juego: string | null }
	| { que: 'pide'; usuario: string }
	| { que: 'acepta'; usuario: string }
	/** Algo cambió en otra pestaña o del otro lado: toca volver a leer la lista. */
	| { que: 'lista' };

export const TOPES = { amigos: 100, mandadas: 20, llegan: 50 };
/** Cada cuánto se puede cambiar de usuario. */
export const DIAS_USUARIO = 30;
/** Un reporte se guarda este tiempo y después se borra solo. */
export const DIAS_REPORTE = 90;

export const MOTIVOS = {
	insulta: 'Insulta o amenaza',
	molesta: 'Molesta y no para',
	datos: 'Pide datos personales, fotos o verse en persona',
	sexual: 'Habla de cosas sexuales',
	usuario: 'Su usuario ofende',
	otro: 'Otra cosa'
} as const;
export type Motivo = keyof typeof MOTIVOS;

/** Minúsculas, números y guion bajo, con una letra al menos. */
export const FORMA = /^(?=.*[a-z])[a-z0-9_]{3,16}$/;
export const limpio = (x: unknown) => (typeof x === 'string' ? x.trim().replace(/^@/, '').toLowerCase() : '');

const QUIEN = ['zorro', 'iguana', 'tucan', 'cometa', 'tigre', 'rana', 'buho', 'delfin', 'colibri', 'pantera', 'cangrejo', 'mapache'];
const COMO = ['lunar', 'veloz', 'dorado', 'curioso', 'valiente', 'de_papel', 'nocturno', 'feliz', 'pixel', 'magico'];
/** Un usuario inventado, para que nadie tenga que usar su nombre. */
export function inventar(azar = Math.random) {
	const de = (l: string[]) => l[Math.floor(azar() * l.length)];
	for (;;) {
		const u = `${de(QUIEN)}_${de(COMO)}${10 + Math.floor(azar() * 90)}`;
		if (FORMA.test(u)) return u;
	}
}
