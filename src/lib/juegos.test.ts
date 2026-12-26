import { existsSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import Estante from './juegos/Estante.svelte';
import Destacado from './juegos/Destacado.svelte';
import { createRawSnippet } from 'svelte';
import { accionDe, destacado, juegos } from './juegos';
import { proyectos } from './proyectos';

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

	it('solo promete jugar lo que se puede abrir', () => {
		for (const j of juegos) {
			const a = accionDe(j);
			expect(!!j.jugar, j.id).toBe(j.estado !== 'camino');
			expect(a.texto).toBe({ juega: 'Jugar', pruebas: 'Probar', camino: 'Ver el código' }[j.estado]);
			if (j.estado === 'camino') expect(a.href).toBe(j.repo);
		}
	});

	it('el estante muestra todos los de la lista, sin video en el HTML', () => {
		const { body } = render(Estante, { props: { lista: juegos } });
		for (const j of juegos) expect(body).toContain(`>${j.nombre}</h3>`);
		expect(body).not.toContain('<video');
	});

	it('el destacado es el primero y su imagen se pide enseguida', () => {
		const { body } = render(Destacado, { props: { juego: destacado, nini: createRawSnippet(() => ({ render: () => '<i></i>' })) } });
		expect(destacado).toBe(juegos[0]);
		expect(body).toMatch(/loading="eager"[^>]*fetchpriority="high"/);
	});
});
