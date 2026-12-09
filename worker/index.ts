/**
 * Punto de entrada del Worker: el sitio de SvelteKit (fetch) más el cron que
 * anuncia en Discord las entradas nuevas de la bitácora (scheduled).
 * `vite build` genera `_worker.js` (ver wrangler.adapter.jsonc) y Wrangler
 * empaqueta este archivo al desplegar.
 */
// @ts-expect-error: lo genera el build de SvelteKit
import sitio from '../.svelte-kit/cloudflare/_worker.js';
import { leerFeed, mensajeDiscord, pendientes } from '../src/lib/avisos';

interface EnvAvisos {
	ASSETS: Fetcher;
	BITACORA_DISCORD: KVNamespace;
	/** Secreto del Worker, configurado en Cloudflare. Nunca en el repo. */
	DISCORD_WEBHOOK_URL?: string;
}

const CLAVE = 'enviadas';

async function anunciar(env: EnvAvisos): Promise<void> {
	if (!env.DISCORD_WEBHOOK_URL) {
		console.log('avisos: sin DISCORD_WEBHOOK_URL, no se publica nada');
		return;
	}

	// Se lee el feed ya desplegado: solo se anuncia lo que está en vivo.
	const res = await env.ASSETS.fetch('https://ninidev20.dev/bitacora/rss.xml');
	if (!res.ok) throw new Error(`avisos: no se pudo leer el RSS (${res.status})`);

	const guardadas = await env.BITACORA_DISCORD.get<string[]>(CLAVE, 'json');
	const { publicar, enviadas } = pendientes(leerFeed(await res.text()), guardadas);

	const hechas = [...enviadas];
	for (const entrada of publicar) {
		const r = await fetch(env.DISCORD_WEBHOOK_URL, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(mensajeDiscord(entrada))
		});
		if (!r.ok) {
			// Se guarda lo enviado hasta aquí; el resto se reintenta en el próximo cron.
			console.error(`avisos: Discord respondió ${r.status} para ${entrada.guid}`);
			break;
		}
		hechas.push(entrada.guid);
	}

	if (guardadas === null || hechas.length !== guardadas.length) {
		await env.BITACORA_DISCORD.put(CLAVE, JSON.stringify(hechas));
	}
	console.log(`avisos: ${hechas.length - enviadas.length} publicadas`);
}

export default {
	fetch: sitio.fetch,
	async scheduled(_evento: ScheduledController, env: EnvAvisos, ctx: ExecutionContext) {
		ctx.waitUntil(anunciar(env));
	}
} satisfies ExportedHandler<EnvAvisos>;
