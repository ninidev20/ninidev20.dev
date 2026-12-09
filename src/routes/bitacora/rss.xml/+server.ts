import { entradas, rss } from '#lib/bitacora.ts';

export const prerender = true;

export function GET() {
	return new Response(rss(entradas, 'https://ninidev20.dev'), {
		headers: { 'content-type': 'application/rss+xml; charset=utf-8' }
	});
}
