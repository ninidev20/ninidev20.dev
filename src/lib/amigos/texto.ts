// Lo que se puede escribir en el chat. Se revisa en el servidor; la página lo usa para avisar antes de mandar.
export const LARGO = 300;

/** Sin caracteres raros ni renglones en blanco de más. */
export const limpiar = (x: unknown) =>
	(typeof x === 'string' ? x : '')
		.normalize('NFC')
		// Letras invisibles y las que voltean el texto: sirven para disfrazar.
		.replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}]/gu, (c) => (c === '\n' || c === '\u200d' ? c : ''))
		.replace(/\p{M}{4,}/gu, '')
		.replace(/[^\S\n]+/g, ' ')
		.replace(/ ?\n[\n ]*/g, '\n')
		.trim();

const CORREO = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i;
const ENLACE = /https?:|www\.|\b[a-z0-9-]+\.(?:com|net|org|gg|io|xyz|app|dev|link|ly|info|site|online|shop|ru|tk)\b|\b[a-z0-9-]+\.(?:me|es|co|pa|tv|mx)\/\w/i;
/** Ocho números o más, aunque vayan separados. */
const TELEFONO = /(?:\d[ .()-]{0,2}){8,}/;
/**
 * Lo que no se manda por chat, por seguridad: con eso se saca a alguien de aquí a donde nadie lo cuida. No lo
 * atrapa todo; para lo demás están bloquear y reportar.
 */
export function prohibido(x: string) {
	if (CORREO.test(x)) return 'Por seguridad, aquí no se mandan correos.';
	if (ENLACE.test(x)) return 'Por seguridad, aquí no se mandan enlaces. Para jugar, usa «Invitar a jugar».';
	if (TELEFONO.test(x)) return 'Por seguridad, aquí no se mandan números de teléfono.';
	return null;
}

export const EDAD = 13;
/** Si ya cumplió, con el mes y el año. El mes en que los cumple todavía no cuenta: no se sabe el día. */
export function cumple(mes: number, ano: number, hoy = new Date()) {
	return (hoy.getFullYear() - ano) * 12 + hoy.getMonth() + 1 - mes > EDAD * 12;
}
