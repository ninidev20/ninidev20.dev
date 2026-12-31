import { env, waitUntil } from 'cloudflare:workers';
import { json, type RequestHandler } from '@sveltejs/kit';
import { Cuentas, Malo, PESO_PARTIDA, SESION } from '#lib/cuenta/cuentas.ts';
import { Caja } from '#lib/cuenta/caja.ts';
import { catalogo, NINARIOS, seVende } from '#lib/cuenta/catalogo.ts';
import { COBROS, listo, type Cobrador } from '#lib/cuenta/cobros.ts';
import { repartir, Ventas } from '#lib/cuenta/ventas.ts';
import { amigos } from '#lib/amigos/amigos.ts';
import { timbre } from '#lib/amigos/llamar.ts';
import { likes } from '#lib/gustos/gustos.ts';
import { esDueno, Numeros } from '#lib/numeros/numeros.ts';
import { abiertas, mandarPin, porGitHub, porGoogle, type Llaves } from '#lib/cuenta/puertas.ts';

export const prerender = false;
const GALLETA = 'nini_cuenta';
let casa: Cuentas | undefined;
let caja: Caja | undefined;
let venta: Ventas | undefined;
let numeros: Numeros | undefined;

/** Los secretos se ponen en Cloudflare; sin ellos, su puerta no sale. */
const llaves = env as Llaves;
const sinGuardar = { 'cache-control': 'no-store' };
const bien = (x: unknown, status = 200) => json(x, { status, headers: sinGuardar });

const cuentas = () => (casa ??= new Cuentas(env.CUENTAS));
const monedas = () => (caja ??= new Caja(env.CUENTAS));
const compras = () => (venta ??= new Ventas(env.CUENTAS));
const ficha = async (cuenta: string) => {
	const [f, pagados, invitado, bolsa] = await Promise.all([cuentas().ficha(cuenta), compras().de(cuenta), compras().invitado(cuenta), monedas().resumen(cuenta)]);
	return { ...f, juegos: [...new Set([...f.juegos, ...pagados, ...invitado])], bolsa };
};
function falla(e: unknown) {
	if (e instanceof Malo) return bien({ error: e.message }, e.estado);
	console.error('cuenta', e);
	return bien({ error: 'Algo falló de nuestro lado. Prueba en un momento.' }, 500);
}
/** Lo que se vende hoy o muy pronto, para que cada juego sepa si va completo o de demo. */
const ventas = () => Object.fromEntries(catalogo.filter((j) => seVende(j)).map((j) => [j.id, { precio: j.venta!.precio, cobra: COBROS[j.venta!.cobra]?.nombre ?? '', pronto: !!j.venta!.pronto }]));

export const GET: RequestHandler = async ({ params, url, cookies }) => {
	try {
		// Quien no tiene cuenta no toca la base: la mayoría solo viene a jugar.
		const galleta = cookies.get(GALLETA);
		const c = galleta ? cuentas() : null;
		const yo = c ? await c.deQuien(galleta) : null;
		if (params.accion === 'yo') {
			if (!c || !yo) return bien({ cuenta: null, ventas: ventas(), moneda: monedas().mirarMoneda(llaves), puertas: abiertas(llaves) });
			waitUntil(c.revisar(yo).catch((e) => console.error('revisar', e)));
			return bien({ cuenta: await ficha(yo), ventas: ventas(), moneda: monedas().mirarMoneda(llaves), puertas: abiertas(llaves), ...((await esDueno(yo)) && { dueno: true }) });
		}
		if (params.accion === 'partida') {
			if (!c || !yo) throw new Malo(401, 'Vuelve a entrar a tu cuenta.');
			return bien(await c.leerPartida(yo, url.searchParams.get('juego')));
		}
		if (params.accion === 'mios') {
			if (!c || !yo) throw new Malo(401, 'Vuelve a entrar a tu cuenta.');
			return bien(await likes(env.CUENTAS).mios(yo));
		}
		if (params.accion === 'numeros') {
			if (!c || !yo) throw new Malo(401, 'Entra a tu cuenta para ver esta página.');
			if (!(await esDueno(yo))) throw new Malo(403, 'Esta página es solo para quien lleva NiniDev20.');
			return bien(await (numeros ??= new Numeros(env.NUMEROS)).resumen());
		}
		const juego = url.searchParams.get('juego');
		if (params.accion === 'monedero') return bien(await monedas().vista(yo, juego, llaves));
		// Lo que ve todo el mundo se guarda un rato en el navegador; lo comprado, solo en el de su dueño.
		if (params.accion === 'arte') return json(await monedas().arte(null, juego), { headers: { 'cache-control': 'public, max-age=3600' } });
		if (params.accion === 'arte-mio') return bien(yo ? await monedas().arte(yo, juego) : {});
		throw new Malo(404, 'No existe.');
	} catch (e) {
		return falla(e);
	}
};

/** Quien cobra avisa desde afuera, sin galleta ni origen: lo que vale es su firma. */
async function aviso(cobra: Cobrador, request: Request) {
	const cuerpo = await request.text();
	if (cuerpo.length > 200_000) throw new Malo(413, 'Eso pesa demasiado.');
	const saludo = Object.hasOwn(COBROS, cobra) && COBROS[cobra].saludar?.(cuerpo);
	if (saludo) return bien(saludo);
	const l = listo(COBROS, cobra, llaves);
	if (!l) throw new Malo(503, 'No hay ventas.');
	const a = await l.cobro.leer(request.headers, cuerpo, l.secreto);
	if (!a) throw new Malo(403, 'Firma no válida.');
	// Si algo falla aquí sale un 500 y quien cobra vuelve a avisar: repetir no entrega dos veces.
	return bien({ que: await repartir(cobra, a, compras(), monedas()) });
}

export const POST: RequestHandler = async ({ params, url, cookies, request }) => {
	try {
		if (params.accion?.startsWith('aviso-')) return await aviso(params.accion.slice(6), request);
		if (request.headers.get('origin') !== url.origin) throw new Malo(403, 'Origen no permitido.');
		const texto = await request.text();
		if (texto.length > (params.accion === 'partida' ? PESO_PARTIDA + 1000 : 20_000)) throw new Malo(413, 'Eso pesa demasiado.');
		let p: Record<string, unknown>;
		try {
			p = (JSON.parse(texto || '{}') ?? {}) as Record<string, unknown>;
		} catch {
			throw new Malo(400, 'No se entiende.');
		}
		const c = cuentas();
		const galleta = cookies.get(GALLETA);
		const pasar = async (cuenta: string) => {
			await c.cerrar(galleta);
			cookies.set(GALLETA, await c.abrir(cuenta), { path: '/', httpOnly: true, secure: true, sameSite: 'lax', maxAge: SESION / 1000 });
			return bien({ cuenta: await ficha(cuenta) });
		};
		switch (params.accion) {
			case 'google': return await pasar(await c.pasar(await porGoogle(p.ficha, p.nonce)));
			case 'github': return await pasar(await c.pasar(await porGitHub(p.codigo, llaves.GITHUB_SECRETO)));
			case 'pin': {
				if (!abiertas(llaves).correo) throw new Malo(503, 'Todavía no podemos mandar correos. Entra de otra forma.');
				const { correo, pin } = await c.darPin(p.correo);
				await mandarPin(correo, pin, llaves.RESEND_LLAVE);
				return bien({ correo });
			}
			case 'pin-listo': return await pasar(await c.usarPin(p.correo, p.pin));
		}
		const yo = await c.deQuien(galleta);
		if (params.accion === 'gusto') {
			// Un like no pide cuenta. La IP solo pasa por el freno de Cloudflare, que la olvida al minuto.
			const { success } = await env.FRENO_GUSTOS.limit({ key: request.headers.get('cf-connecting-ip') ?? 'nadie' });
			if (!success) throw new Malo(429, 'Vas muy rápido. Prueba en un minuto.');
			return bien({ n: await likes(env.CUENTAS).gusto(yo, p.juego, p.si, p.marca), cuenta: !!yo });
		}
		if (!yo) throw new Malo(401, 'Vuelve a entrar a tu cuenta.');
		switch (params.accion) {
			case 'nombre': await c.renombrar(yo, p.nombre); return bien({ cuenta: await ficha(yo) });
			case 'reclamar': {
				await (p.clave ? c.reclamarClave(yo, p.juego, p.clave) : c.reclamarPago(yo, p.juego, p.ficha));
				return bien({ cuenta: await ficha(yo) });
			}
			case 'partida': {
				const version = await c.guardarPartida(yo, p.juego, p.datos, p.version);
				return version ? bien({ version }) : bien({ error: 'Hay una partida más nueva en otro aparato.' }, 409);
			}
			case 'favorito': await likes(env.CUENTAS).favorito(yo, p.juego, p.si); return bien({});
			case 'juntar': return bien(await likes(env.CUENTAS).juntar(yo, p));
			case 'pagar': return bien({ url: await (p.paquete ? monedas().pagar(yo, p.juego, p.paquete, llaves, p.con === NINARIOS.cobra && (await compras().prueba(yo))) : compras().pagar(yo, p.juego, llaves, p.con)) });
			case 'canjear': await monedas().canjear(yo, p.juego, p.cosa, p.precio); return bien(await monedas().vista(yo, p.juego, llaves));
			case 'recoger': await monedas().recoger(yo, p.juego); return bien(await monedas().vista(yo, p.juego, llaves));
			case 'devolver': await monedas().devolver(yo, p.juego, p.cosa); return bien(await monedas().vista(yo, p.juego, llaves));
			case 'salir':
			case 'borrar': {
				if (params.accion === 'borrar') {
					await monedas().borrar(yo);
					await compras().borrar(yo);
					await likes(env.CUENTAS).borrar(yo);
					await amigos(env.CUENTAS).borrar(yo);
					await c.borrar(yo);
				}
				// Sus juegos abiertos dejan de recibir avisos de sus amigos.
				const s = params.accion === 'salir' && (await c.sesion(galleta!));
				waitUntil(timbre(env, yo).colgar(s ? s.huella : undefined).catch((e: unknown) => console.error('timbre', e)));
				if (params.accion === 'salir') await c.cerrar(galleta);
				cookies.delete(GALLETA, { path: '/' });
				return bien({ cuenta: null });
			}
		}
		throw new Malo(404, 'No existe.');
	} catch (e) {
		return falla(e);
	}
};
