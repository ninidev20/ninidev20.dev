// Revisa ninidev20.dev en vivo, en un navegador: likes y favoritos, y que cada juego avise una vez. No suma a los
// números: el aviso se atrapa antes de salir, y el like que da lo quita.
import { chromium, firefox, webkit } from 'playwright';
const cual = process.argv[2], H = 'https://ninidev20.dev', mal = [], di = (t) => console.log(`::notice title=${cual}::${t}`);
const b = await { chromium, firefox, webkit }[cual].launch({ headless: false, ...(cual === 'chromium' && { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), ...(cual === 'firefox' && { firefoxUserPrefs: { 'webgl.force-enabled': true } }) });
const pag = async (w = 390) => { const c = await b.newContext({ viewport: { width: w, height: 800 }, locale: 'es-PA' }), p = await c.newPage(); p.setDefaultTimeout(60000); p.errores = []; p.on('pageerror', (e) => p.errores.push(e.message)); return p; };
const paso = async (n, f) => { try { di(`${n}: ${await f()}`); } catch (e) { mal.push(`${n}: ${e.message.split('\n')[0]}`); } };
const cierto = (x, t) => { if (!x) throw new Error(t); };
await paso('servidor', async () => { const p = await pag(); await p.goto(H + '/privacidad'); return p.evaluate(async () => { const m = (b) => fetch('/latido', { method: 'POST', body: b, credentials: 'omit' }).then((r) => r.status); return `aviso vacío ${await m('heliara 0 0 0')}, aviso inventado ${await m('otro 1 1 1')}, público ${JSON.stringify(await (await fetch('/latido')).json())}`; }); });
await paso('likes y favoritos', async () => {
	const p = await pag(), f = p.locator('.juego', { has: p.getByRole('heading', { name: 'Aevora', exact: true }) }), like = f.locator('.like'), fav = f.locator('.favorito'), primero = () => p.locator('.estante h3').first().textContent();
	await p.goto(H + '/recreo/'); await p.waitForTimeout(2500); const antes = await primero();
	await like.click(); await fav.click(); await p.waitForTimeout(1500); const n = (await like.locator('.n').innerText()).replace(/\s+/g, ' ');
	try {
	const guardado = await p.evaluate(() => localStorage.getItem('nini.gustos')), t1 = Date.now();
	await p.reload(); const puesto = (l) => l.and(p.locator('[aria-pressed=true]')).waitFor({ timeout: 15000 }).then(() => Date.now() - t1, () => -1);
	const [tl, tf] = [await puesto(like), await puesto(fav)]; di(`memoria ${guardado}; al recargar, corazón a los ${tl} ms y estrella a los ${tf} ms`);
	cierto((await like.getAttribute('aria-pressed')) === 'true' && (await fav.getAttribute('aria-pressed')) === 'true', 'no se guardaron al recargar'); cierto((await primero()) === 'Aevora', 'el favorito no salió primero');
	for (const w of [320, 360, 390, 1280]) { await p.setViewportSize({ width: w, height: 800 }); await p.waitForTimeout(200); cierto((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `se sale a ${w}`); }
	return `antes primero ${antes}, después Aevora; ${n}`;
	} finally { const r = p.waitForResponse((x) => x.url().endsWith('/gusto')); await like.click(); cierto((await r).ok(), 'no se pudo quitar'); await fav.click(); }
	
});
const JUEGOS = {
	heliara: (p) => p.locator('.correr').click(), zadkira: (p) => p.locator('.jugar').click(), aevora: (p) => p.mouse.click(200, 400),
	villamona: async (p) => { await p.locator('.jugar').click(); await p.locator('#nombre').fill('Prueba'); await p.getByRole('button', { name: 'Mudarme' }).click(); },
	pumzaka: (p) => p.getByRole('button', { name: 'Contra bots' }).click(),
	noctara: async (p) => { await p.locator('.portada .principal').first().click(); await p.waitForTimeout(1500); await p.locator('button.principal').last().click(); }
};
for (const [id, jugar] of Object.entries(JUEGOS)) await paso(id, async () => {
	const p = await pag(), van = []; let carga = 0, pide = 0; const t0 = Date.now();
	await p.addInitScript((id) => { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }); if (id === 'pumzaka' && !localStorage.getItem('pumzaka.ajustes')) localStorage.setItem('pumzaka.ajustes', '{}'); }, id);
	await p.route('**/latido', (r) => (r.request().method() === 'POST' ? (van.push(r.request().postData()), r.fulfill({ status: 204 })) : r.continue()));
	await p.route(/\/noctara\/cuenta/, (r) => (r.request().method() === 'POST' ? r.fulfill({ status: 204 }) : r.continue()));
	p.on('request', (q) => { if (q.url().endsWith('/latido.js')) pide ||= Date.now() - t0; });
	await p.goto(`${H}/${id}/`); carga = Date.now() - t0; await p.waitForTimeout(3000);
	const m = (await p.locator('body').innerText()).match(/\d[\d,.]* (partidas? jugadas?|jugando ahora)/)?.[0] ?? 'sin número todavía';
	await jugar(p); for (let i = 0; i < 45 && !van.length; i++) await p.waitForTimeout(1000); await p.waitForTimeout(2000);
	cierto(van.length === 1 && van[0] === `${id} 1 1 1`, `avisos: ${JSON.stringify(van)}`); cierto(!p.errores.length, p.errores[0]); await p.context().close();
	return `abre en ${carga} ms, pide el conteo a los ${pide} ms, avisa «${van[0]}», menú: ${m}`;
});
await b.close(); for (const m of mal) console.log(`::error title=${cual}::${m}`); process.exit(mal.length ? 1 : 0);
