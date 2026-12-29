import { env } from 'cloudflare:workers';
import { json, type RequestHandler } from '@sveltejs/kit';
import { likes } from '#lib/gustos/gustos.ts';
import { leerAviso, Numeros } from '#lib/numeros/numeros.ts';
import type { Publico } from '#lib/numeros/comun.ts';

export const prerender = false;
let numeros: Numeros | undefined;
const casa = () => (numeros ??= new Numeros(env.NUMEROS));

/** Lo que se muestra en público. El navegador lo guarda un minuto; en un día lleno, una hora, para no gastar pedidos. */
export const GET: RequestHandler = async () => {
	try {
		// Los likes viajan aquí para que las fichas hagan un solo pedido. Si fallan, el conteo sale igual.
		const [{ publico, lleno }, gustos] = await Promise.all([
			casa().publico(),
			likes(env.CUENTAS).cuantos().catch((e): Record<string, number> => {
				console.error('gustos', e);
				return {};
			})
		]);
		const todo: Publico = { ...publico };
		for (const [id, n] of Object.entries(gustos)) todo[id] = { ...todo[id], gustos: n };
		return json(todo, { headers: { 'cache-control': `public, max-age=${lleno ? 3600 : 60}` } });
	} catch (e) {
		console.error('latido', e);
		return json({}, { headers: { 'cache-control': 'public, max-age=300' } });
	}
};

/** Un aviso de static/latido.js. 429: por hoy no caben más y ese navegador deja de avisar hasta mañana. */
export const POST: RequestHandler = async ({ request, url }) => {
	const nada = (status: number) => new Response(null, { status, headers: { 'cache-control': 'no-store' } });
	if (request.headers.get('origin') !== url.origin) return nada(403);
	if (Number(request.headers.get('content-length') ?? 99) > 40) return nada(400);
	// La IP solo pasa por el freno de Cloudflare, que la olvida al minuto. No se guarda ni se junta con el aviso.
	const { success } = await env.FRENO.limit({ key: request.headers.get('cf-connecting-ip') ?? 'nadie' });
	if (!success) return nada(403);
	const aviso = leerAviso(await request.text());
	if (!aviso) return nada(400);
	try {
		return nada((await casa().sumar(aviso)) ? 204 : 429);
	} catch (e) {
		console.error('latido', e);
		return nada(503);
	}
};
