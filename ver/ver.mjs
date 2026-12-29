import { chromium, firefox, webkit } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('fotos', { recursive: true });
createServer((q, r) => (r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }), r.end(readFileSync('aevora.html')))).listen(4190);
const lineas = [];
const di = (t) => (console.log(t), lineas.push(t), writeFileSync('fotos/informe.txt', lineas.join('\n')));
const paginas = { aevora: 'http://localhost:4190/aevora/', portada: 'http://localhost:4173/', recreo: 'http://localhost:4173/recreo/', proyectos: 'http://localhost:4173/proyectos' };
await Promise.all([[chromium, 'chromium'], [firefox, 'firefox'], [webkit, 'webkit']].map(async ([m, n]) => {
	const nav = await m.launch();
	await Promise.all(Object.entries(paginas).map(async ([id, u]) => {
		for (const w of [320, 360, 390, 1366]) {
			try {
				const c = await nav.newContext({ viewport: { width: w, height: w < 500 ? 800 : 768 }, reducedMotion: 'reduce' });
				const p = await c.newPage(); const errores = [];
				p.on('pageerror', (e) => errores.push(e.message));
				await p.goto(u);
				await p.evaluate(async () => { for (const i of document.images) i.loading = 'eager'; await Promise.race([Promise.all([...document.images].map((i) => i.decode().catch(() => 0))), new Promise((s) => setTimeout(s, 6000))]); });
				const r = await p.evaluate(() => ({ sale: document.documentElement.scrollWidth - innerWidth, rotas: [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src), enlaces: [...document.querySelectorAll('a')].map((a) => a.href).filter((h) => /\/(myria|aevora)\//.test(h)), pronto: [...document.querySelectorAll('.estado')].filter((e) => e.textContent.trim() === 'Próximamente').length }));
				di(`${n} ${w} ${id}: ${JSON.stringify({ ...r, errores })}`);
				if (n === 'chromium' ? w !== 360 : w === 390 || (w === 1366 && id === 'aevora')) await p.screenshot({ path: `fotos/${id}-${n}-${w}.jpg`, type: 'jpeg', quality: 60, fullPage: true });
				await c.close();
			} catch (e) { di(`${n} ${w} ${id} FALLÓ ${e.message}`); }
		}
	}));
	await nav.close();
}));
process.exit(0);
