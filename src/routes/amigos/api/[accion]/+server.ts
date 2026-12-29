import { env, waitUntil } from 'cloudflare:workers';
import { json, type RequestHandler } from '@sveltejs/kit';
import { amigos } from '#lib/amigos/amigos.ts';
import type { Aviso, Conversacion, EstadoSala, Todo } from '#lib/amigos/comun.ts';
import { avisar as sonar, timbre } from '#lib/amigos/llamar.ts';
import { enlaceDe } from '#lib/amigos/salas.ts';
import { Cuentas, Malo } from '#lib/cuenta/cuentas.ts';
import { esDueno } from '#lib/numeros/numeros.ts';

export const prerender = false;
let cuentas: Cuentas | undefined;

const bien = (x: unknown, status = 200) => json(x, { status, headers: { 'cache-control': 'no-store' } });
function falla(e: unknown) {
	if (e instanceof Malo) return bien({ error: e.message }, e.estado);
	console.error('amigos', e);
	return bien({ error: 'Algo falló de nuestro lado. Prueba en un momento.' }, 500);
}
const casa = () => amigos(env.CUENTAS);
/** Después de contestar: quien pide no espera a que suene del otro lado. */
const avisar = (cuenta: string | null, a: Aviso) => void (cuenta && waitUntil(sonar(env, [cuenta], a)));

async function quien(galleta: string | undefined) {
	const yo = galleta ? await (cuentas ??= new Cuentas(env.CUENTAS)).deQuien(galleta) : null;
	if (!yo) throw new Malo(401, 'Entra a tu cuenta para ver a tus amigos.');
	return yo;
}
async function todo(yo: string): Promise<Todo> {
	const { todo, hay } = await casa().todo(yo);
	// La base dice quién parece conectado; su timbre lo confirma.
	const mia = todo.yo && timbre(env, yo).partida().then((p) => (todo.yo!.partida = p)).catch(() => null);
	await Promise.all([
		mia,
		...todo.amigos.map(async (a) => {
			const c = hay.get(a.usuario);
			if (!c) return;
			const ahora = await timbre(env, c).como().catch(() => null);
			a.conectado = ahora !== null;
			a.juego = ahora || null;
		})
	]);
	return todo;
}
/** Quien invitó dice si su partida sigue. Si no contesta, se puede probar igual. */
const sigue = async (f: { id: number; de: string; juego: string; sala: string }): Promise<EstadoSala> =>
	casa().vencida(f.id) ? 'vencida' : timbre(env, f.de).sigue(f.juego, f.sala).catch(() => 'cerrada' as const);
async function conversacion(yo: string, usuario: unknown): Promise<Conversacion> {
	const { filas, chat } = await casa().conversacion(yo, usuario);
	const ultimas = new Map(filas.filter((f) => f.juego).map((f) => [f.de, f.id]));
	const mensajes = filas.map(async ({ id, de, juego, sala, texto }) => {
		if (!juego || !sala) return { id, mio: de === yo, texto: texto ?? '' };
		return { id, mio: de === yo, invita: { juego, estado: casa().vencida(id) ? ('vencida' as const) : ultimas.get(de) === id ? await sigue({ id, de, juego, sala }) : null } };
	});
	return { mensajes: await Promise.all(mensajes), chat };
}

export const GET: RequestHandler = async ({ params, url, cookies }) => {
	try {
		const yo = await quien(cookies.get('nini_cuenta'));
		switch (params.accion) {
			case 'todo': return bien(await todo(yo));
			case 'conversacion': return bien(await conversacion(yo, url.searchParams.get('con')));
			case 'enlace': return bien({ usuario: await casa().deEnlace(url.searchParams.get('de')) });
			case 'reportes': {
				if (!(await esDueno(yo))) throw new Malo(403, 'Esta página es solo para quien lleva NiniDev20.');
				return bien(await casa().reportes());
			}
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
		if (texto.length > 4000) throw new Malo(413, 'Eso pesa demasiado.');
		let p: Record<string, unknown>;
		try {
			p = (JSON.parse(texto || '{}') ?? {}) as Record<string, unknown>;
		} catch {
			throw new Malo(400, 'No se entiende.');
		}
		const yo = await quien(cookies.get('nini_cuenta')), c = casa();
		// Escribir y leer van por su propio freno, más suelto.
		const charla = params.accion === 'escribir' || params.accion === 'visto';
		if (!(await (charla ? env.FRENO_CHARLA : env.FRENO_AMIGOS).limit({ key: yo })).success) throw new Malo(429, 'Vas muy rápido. Prueba en un minuto.');
		switch (params.accion) {
			case 'usuario': {
				await c.llamarse(yo, p.usuario, (await cuentas!.ficha(yo)).correo);
				break;
			}
			case 'pedir': {
				const r = await c.pedir(yo, p);
				const { usuario } = await c.yo(yo);
				avisar(r.suena, { que: r.ya ? 'acepta' : 'pide', usuario });
				return bien({ usuario: r.usuario, ya: r.ya, todo: await todo(yo) });
			}
			case 'aceptar': {
				const otro = await c.aceptar(yo, p.usuario);
				avisar(otro, { que: 'acepta', usuario: (await c.yo(yo)).usuario });
				break;
			}
			case 'rechazar': await c.rechazar(yo, p.usuario); break;
			case 'cancelar': avisar(await c.cancelar(yo, p.usuario), { que: 'lista' }); break;
			case 'quitar': avisar(await c.quitar(yo, p.usuario), { que: 'lista' }); break;
			case 'callar': await c.callar(yo, p.usuario, p.si === true); break;
			case 'bloquear': avisar(await c.bloquear(yo, p.usuario), { que: 'lista' }); break;
			case 'desbloquear': await c.desbloquear(yo, p.usuario); break;
			case 'reportar': {
				await c.reportar(yo, p);
				if (p.bloquear === true) avisar(await c.bloquear(yo, p.usuario), { que: 'lista' });
				break;
			}
			case 'ocultarse': {
				await c.ocultarse(yo, p.si === true);
				await timbre(env, yo).ocultar(p.si === true);
				break;
			}
			case 'invitar': {
				// La sala no la dice la página: se le pregunta al juego que esa persona tiene abierto.
				const s = await timbre(env, yo).sala();
				if (!s) throw new Malo(409, 'Abre primero una partida con amigos.');
				const i = await c.invitar(yo, p.usuario, s.juego, s.sala);
				avisar(i.a, i.suena ? { que: 'invita', usuario: (await c.yo(yo)).usuario, id: i.id, juego: s.juego } : { que: 'lista' });
				break;
			}
			case 'chat': {
				await c.encender(yo, p.si === true);
				// A quien tenga su conversación abierta le sale o se le va la caja de escribir.
				waitUntil(c.conectados(yo).then((l) => sonar(env, l, { que: 'lista' })));
				break;
			}
			case 'escribir': {
				const m = await c.escribir(yo, p.usuario, p.texto);
				avisar(m.a, { que: 'mensaje', usuario: m.yo, id: m.id, texto: m.texto, callado: m.callado });
				avisar(yo, { que: 'mio', usuario: m.otro, id: m.id, texto: m.texto });
				return bien({ id: m.id, texto: m.texto });
			}
			case 'unirme': {
				const f = await c.invitacion(yo, p.usuario, p.id), estado = await sigue(f);
				return bien({ estado, ...(estado !== 'vencida' && { ir: enlaceDe(f.juego, f.sala) }) });
			}
			case 'visto': {
				await c.ver(yo, p.usuario, p.id);
				return bien({});
			}
			case 'otro-enlace': await c.otroEnlace(yo); break;
			case 'atender': {
				if (!(await esDueno(yo))) throw new Malo(403, 'Esta página es solo para quien lleva NiniDev20.');
				const vetado = await c.atender(p.id, p.vetar);
				if (vetado) waitUntil(timbre(env, vetado).colgar('').catch(() => {}));
				return bien(await c.reportes());
			}
			default: throw new Malo(404, 'No existe.');
		}
		// Sus otras pestañas también se ponen al día.
		avisar(yo, { que: 'lista' });
		return bien({ todo: await todo(yo) });
	} catch (e) {
		return falla(e);
	}
};
