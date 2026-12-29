// Los juegos que abren partidas con amigos, y cómo se entra a cada una. El enlace se arma siempre aquí: lo que
// llega de afuera es solo un código con su forma exacta, nunca una dirección.
export const SALAS: Readonly<Record<string, { codigo: RegExp; entrar: string; /** Abre el juego ya con una sala para amigos. */ nueva: string }>> = {
	villamona: { codigo: /^[a-z0-9]{8}$/, entrar: '/villamona/#casa-', nueva: '/villamona/#con-amigos' },
	heliara: { codigo: /^[A-HJ-NP-Z2-9]{5}$/, entrar: '/heliara/#sala-', nueva: '/heliara/#con-amigos' },
	zadkira: { codigo: /^[a-z2-9]{6}$/, entrar: '/zadkira/#sala-', nueva: '/zadkira/#con-amigos' },
	pumzaka: { codigo: /^[A-Z0-9]{5}$/, entrar: '/pumzaka/#sala=', nueva: '/pumzaka/#con-amigos' },
	noctara: { codigo: /^[a-z0-9]{8}$/, entrar: '/noctara/#sala-', nueva: '/noctara/#con-amigos' }
};
export const sirve = (juego: unknown, sala: unknown) => typeof juego === 'string' && Object.hasOwn(SALAS, juego) && typeof sala === 'string' && SALAS[juego].codigo.test(sala);
export const enlaceDe = (juego: string, sala: string) => SALAS[juego].entrar + sala;
