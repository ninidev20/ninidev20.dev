// Usuarios que se pueden leer en voz alta. La lista de palabras es la de Pumzaka (servidor/filtro.ts): si
// allá crece, aquí también. No pretende atraparlo todo: para lo que se cuele está el reporte.
const FEAS = ['puta', 'puto', 'verga', 'pinga', 'chucha', 'cueco', 'maricon', 'marica', 'pendej', 'mierda', 'cabron', 'culiao', 'culero', 'concha', 'polla', 'joder', 'zorra', 'perra', 'violad', 'violar', 'hitler', 'nazi', 'negrata', 'sudaca', 'mongol', 'retrasad', 'suicid', 'porno', 'pedofil', 'fuck', 'shit', 'bitch', 'cunt', 'nigg', 'faggot', 'whore', 'slut', 'rape', 'penis', 'vagina', 'dick', 'cock', 'porn'];
/** Palabras sanas que llevan una fea adentro. */
const SANAS = ['computa', 'reputa', 'disputa', 'diputa', 'imputa', 'amputa', 'conchagua', 'ampolla', 'repolla', 'mongolia', 'peacock', 'hancock', 'cocktail', 'cockpit', 'grape', 'drape', 'trapero', 'scrape', 'vergara', 'convergan', 'divergan', 'pingaso', 'emperra', 'zoraid', 'zoray'];
const LETRA: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b' };
/** Se parecen a nosotros: nadie más los usa. */
const DE_LA_CASA = ['nini', 'admin', 'soporte', 'support', 'moderador', 'moderator', 'oficial', 'staff', 'recreo', 'essia', 'ricardo', 'sanjur'];

export function fea(n: string) {
	let s = n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[0134578]/g, (c) => LETRA[c]).replace(/[^a-zñ]/g, '');
	for (const b of SANAS) s = s.replaceAll(b, '_');
	// «puuuta» también cuenta. Las que llevan letra doble se buscan con ella: si no, «esperanza» caería por «perra».
	const una = s.replace(/(.)\1+/g, '$1'), dos = s.replace(/(.)\1{2,}/g, '$1$1');
	return FEAS.some((f) => (/(.)\1/.test(f) ? dos : una).includes(f));
}
export const deLaCasa = (n: string) => {
	const s = n.replace(/[0134578]/g, (c) => LETRA[c]).replace(/[^a-z]/g, '');
	return DE_LA_CASA.some((x) => s.startsWith(x));
};
