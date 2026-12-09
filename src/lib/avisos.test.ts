import { describe, expect, it } from 'vitest';
import { leerFeed, mensajeDiscord, pendientes } from './avisos';

const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<item><title>Nueva &amp; brillante</title><link>https://ninidev20.dev/bitacora/b</link><guid isPermaLink="true">https://ninidev20.dev/bitacora/b</guid><description>Resumen &lt;b&gt;</description></item>
<item><title>Vieja</title><link>https://ninidev20.dev/bitacora/a</link><guid isPermaLink="true">https://ninidev20.dev/bitacora/a</guid><description>Otra</description></item>
</channel></rss>`;

describe('leerFeed', () => {
	it('extrae las entradas y desescapa el XML', () => {
		expect(leerFeed(feed)).toEqual([
			{
				guid: 'https://ninidev20.dev/bitacora/b',
				titulo: 'Nueva & brillante',
				enlace: 'https://ninidev20.dev/bitacora/b',
				resumen: 'Resumen <b>'
			},
			{
				guid: 'https://ninidev20.dev/bitacora/a',
				titulo: 'Vieja',
				enlace: 'https://ninidev20.dev/bitacora/a',
				resumen: 'Otra'
			}
		]);
	});
});

describe('pendientes', () => {
	const entradas = leerFeed(feed);

	it('la primera vez no publica nada: marca todo como ya enviado', () => {
		expect(pendientes(entradas, null)).toEqual({ publicar: [], enviadas: ['https://ninidev20.dev/bitacora/b', 'https://ninidev20.dev/bitacora/a'] });
	});

	it('publica solo lo nuevo, de la más vieja a la más nueva', () => {
		const r = pendientes(entradas, ['https://ninidev20.dev/bitacora/a']);
		expect(r.publicar.map((e) => e.titulo)).toEqual(['Nueva & brillante']);
	});

	it('no publica nada si ya se envió todo', () => {
		const todo = entradas.map((e) => e.guid);
		expect(pendientes(entradas, todo).publicar).toEqual([]);
	});
});

describe('mensajeDiscord', () => {
	it('arma un embed con título, resumen y enlace, sin menciones', () => {
		const m = mensajeDiscord(leerFeed(feed)[0]);
		expect(m.allowed_mentions).toEqual({ parse: [] });
		expect(m.embeds[0]).toMatchObject({
			title: 'Nueva & brillante',
			url: 'https://ninidev20.dev/bitacora/b',
			description: 'Resumen <b>'
		});
	});
});
