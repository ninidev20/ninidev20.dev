import { env, waitUntil } from 'cloudflare:workers';
import { json, type RequestHandler } from '@sveltejs/kit';
import { Cuentas, Malo, PESO_PARTIDA, SESION } from '#lib/cuenta/cuentas.ts';
import { catalogo, seVende } from '#lib/cuenta/catalogo.ts';

export const prerender = false;
const GALLETA = 'nini_cuenta';
let casa: Cuentas | undefined;

const sinGuardar = { 'cache-control': 'no-store' };
const bien = (x: unknown, status = 200) => json(x, { status, headers: sinGuardar });

const cuentas = () => (casa ??= new Cuentas(env.CUENTAS));
function falla(e: unknown) {
	if (e instanceof Malo) return bien({ error: e.message }, e.estado);
	console.error('cuenta', e);
	return bien({ error: 'Algo falló de nuestro lado. Prueba en un momento.' }, 500);
}
/** Lo que se vende hoy, para que cada juego sepa si va completo o de demo. */
const ventas = () => Object.fromEntries(catalogo.filter((j) => seVende(j)).map((j) => [j.id, { precio: j.venta!.precio }]));

export const GET: RequestHandler = async ({ params, url, cookies }) => {
	try {
		// Quien no tiene cuenta no toca la base: la mayoría solo viene a jugar.
		const galleta = cookies.get(GALLETA);
		const c = galleta ? cuentas() : null;
		const yo = c ? await c.deQuien(galleta) : null;
		if (params.accion === 'yo') {
			if (!c || !yo) return bien({ cuenta: null, ventas: ventas() });
			waitUntil(c.revisar(yo).catch((e) => console.error('revisar', e)));
			return bien({ cuenta: await c.ficha(yo), ventas: ventas() });
		}
		if (params.accion === 'partida') {
			if (!c || !yo) throw new Malo(401, 'Vuelve a entrar a tu cuenta.');
			return bien(await c.leerPartida(yo, url.searchParams.get('juego')));
		}
		throw new Malo(404, 'No existe.');
	} catch (e) {
		return falla(e);
	}
};

export const POST: RequestHandler = async ({ params, url, cookies, request }) => {
	try {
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
		const sitio = { origen: url.origin, rp: url.hostname };
		const galleta = cookies.get(GALLETA);
		const pasar = async (cuenta: string) => {
			await c.cerrar(galleta);
			cookies.set(GALLETA, await c.abrir(cuenta), { path: '/', httpOnly: true, secure: true, sameSite: 'lax', maxAge: SESION / 1000 });
			return bien({ cuenta: await c.ficha(cuenta) });
		};
		switch (params.accion) {
			case 'crear': return bien(await c.pedirCrear(p.nombre, sitio));
			case 'crear-listo': return await pasar(await c.guardarLlave('crear', p.respuesta as never, sitio));
			case 'entrar': return bien(await c.pedirEntrar(sitio));
			case 'entrar-listo': return await pasar(await c.entrar(p.respuesta as never, sitio));
			case 'usar-codigo': return await pasar(await c.usarCodigo(p.codigo));
		}
		const yo = await c.deQuien(galleta);
		if (!yo) throw new Malo(401, 'Vuelve a entrar a tu cuenta.');
		switch (params.accion) {
			case 'llave': return bien(await c.pedirLlave(yo, sitio));
			case 'llave-lista': await c.guardarLlave('llave', p.respuesta as never, sitio, yo); return bien({ cuenta: await c.ficha(yo) });
			case 'codigo': return bien({ codigo: await c.darCodigo(yo) });
			case 'reclamar': {
				await (p.clave ? c.reclamarClave(yo, p.juego, p.clave) : c.reclamarPago(yo, p.juego, p.ficha));
				return bien({ cuenta: await c.ficha(yo) });
			}
			case 'partida': {
				const version = await c.guardarPartida(yo, p.juego, p.datos, p.version);
				return version ? bien({ version }) : bien({ error: 'Hay una partida más nueva en otro aparato.' }, 409);
			}
			case 'salir':
			case 'borrar': {
				if (params.accion === 'borrar') await c.borrar(yo);
				else await c.cerrar(galleta);
				cookies.delete(GALLETA, { path: '/' });
				return bien({ cuenta: null });
			}
		}
		throw new Malo(404, 'No existe.');
	} catch (e) {
		return falla(e);
	}
};
