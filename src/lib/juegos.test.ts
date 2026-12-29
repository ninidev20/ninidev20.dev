import { existsSync, statSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'svelte/server';
import Estante from './juegos/Estante.svelte';
import Destacado from './juegos/Destacado.svelte';
import { accionDe, destacado, juegos, myriaPorDentro, nombresAbiertos, vienePronto } from './juegos';
import { experiencias } from './destinos';
import { proyectos } from './proyectos';
import Biblioteca from './cuenta/Biblioteca.svelte';
import type { Ficha } from './cuenta/cuentas';
import Portada from '../routes/+page.svelte';
import Recreo from '../routes/recreo/+page.svelte';
import Proyectos from '../routes/proyectos/+page.svelte';

vi.mock('$app/state', () => ({ page: { url: new URL('https://ninidev20.dev/') } }));

describe('juegos', () => {
	it('cada juego tiene repo público, imagen y un clip liviano', () => {
		for (const j of juegos) {
			expect(j.repo).toBe(`https://github.com/ninidev20/${j.id}`);
			expect(proyectos.map((p) => p.slug), j.id).toContain(j.id);
			expect(existsSync(`static${j.poster}`), j.poster).toBe(true);
			expect(statSync(`static${j.poster}`).size).toBeLessThan(70_000);
			if (j.clip) expect(statSync(`static${j.clip}`).size, j.clip).toBeLessThan(800_000);
		}
	});

	it('van del más nuevo al más viejo', () => {
		const fechas = juegos.map((j) => j.desde);
		for (const f of fechas) expect(f).toMatch(/^\d{4}-\d{2}-\d{2}$/);
		expect(fechas).toEqual([...fechas].sort().reverse());
	});

	it('todos se ven con juego real: ninguno se queda sin clip', () => {
		for (const t of [...juegos, myriaPorDentro]) {
			expect(t.clip, t.descripcion).toMatch(/^\/juegos\/clips\/.+\.mp4$/);
			expect(existsSync(`static${t.clip}`), t.clip).toBe(true);
		}
		for (const e of experiencias) expect(existsSync(`static${e.ilustracion}`), e.ilustracion).toBe(true);
	});

	it('solo promete jugar lo que se puede abrir', () => {
		for (const j of juegos) {
			const a = accionDe(j);
			expect(!!j.jugar, j.id).toBe(j.estado !== 'camino');
			const cerrado = j.estado === 'camino' || j.estado === 'pronto';
			expect(a.texto).toBe(cerrado ? 'Ver el código' : 'Jugar');
			if (cerrado) expect(a.href).toBe(j.repo);
		}
	});

	it('Myria y Aevora vienen pronto: se ven, pero no se abren en ninguna página', () => {
		expect(['myria', 'aevora'].every(vienePronto)).toBe(true);
		expect(nombresAbiertos).toBe('Heliara, Zadkira, Villamona, Pumzaka y Noctara');
		const cuenta = { logros: {}, juegos: [] } as unknown as Ficha;
		const paginas = [render(Portada), render(Recreo), render(Proyectos), render(Biblioteca, { props: { cuenta, ventas: {} } })];
		for (const { body } of paginas) {
			expect(body).toContain('Próximamente');
			expect(body).toContain('Myria');
			expect(body).not.toMatch(/href="[^"]*\/(myria|aevora)\/[^"]*"/);
		}
	});

	it('el estante muestra todos los de la lista, sin video en el HTML', () => {
		const { body } = render(Estante, { props: { lista: juegos } });
		for (const j of juegos) expect(body).toContain(`>${j.nombre}</h3>`);
		expect(body).not.toContain('<video');
	});

	it('el destacado es el primero, y no compite con la bienvenida por la primera carga', () => {
		const { body } = render(Destacado, { props: { juego: destacado } });
		expect(destacado).toBe(juegos[0]);
		expect(body).toContain(`>${destacado.nombre}</h2>`);
		expect(body).toMatch(/<img [^>]*loading="lazy"/);
		expect(body).not.toContain('<video');
	});

	it('cada juego terminado muestra su portada ilustrada antes del video, y el clip sigue ahí', () => {
		const { body } = render(Estante, { props: { lista: juegos } });
		for (const j of juegos) {
			expect(j.clip, j.id).toBeTruthy();
			// Los que están en pruebas o en camino pueden esperar su ilustración.
			if (j.estado !== 'juega' && !j.portada) continue;
			expect(j.portada, j.id).toBe(j.id);
			for (const f of ['avif', 'webp']) {
				expect(body).toContain(`/anime/${j.portada}.${f}`);
				expect(statSync(`static/anime/${j.portada}.${f}`).size).toBeLessThan(120_000);
			}
		}
	});
});
