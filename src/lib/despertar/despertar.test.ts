import { render } from 'svelte/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('$app/state', () => ({ page: { url: new URL('https://ninidev20.dev/') } }));

import { desplazamiento, fotogramasDeCurva, retrasos, UMBRAL } from './movimiento';
import Tarjetas from './Tarjetas.svelte';
import ArteMyria from './ArteMyria.svelte';
import ArteEidos from './ArteEidos.svelte';
import ArteKinetra from './ArteKinetra.svelte';
import Portada from '../../routes/+page.svelte';
import Juegos from '../../routes/games/+page.svelte';
import portadaFuente from '../../routes/+page.svelte?raw';
import movimientoFuente from './movimiento.ts?raw';
import { experiencias } from '#lib/destinos.ts';

const portada = render(Portada).body;
const juegos = render(Juegos).body;

describe('movimiento: piezas puras', () => {
	it('escalona la cascada con el paso del guion', () => {
		expect(retrasos(3, 42)).toEqual([0, 42, 84]);
		expect(retrasos(0, 42)).toEqual([]);
	});

	it('recorre la curva de principio a fin y termina quieta en el último punto', () => {
		const f = fotogramasDeCurva(100, 4, (d) => ({ x: d, y: 0 }));
		expect(f).toHaveLength(5);
		expect(f[0].transform).toBe('translate(0px, 0px)');
		expect(f[1].transform).toBe('translate(25px, -3px)');
		expect(f.at(-1)!.transform).toBe('translate(100px, 0px)');
	});

	it('FLIP: mide cuánto se movió una tarjeta, o nada si no se movió', () => {
		expect(desplazamiento({ left: 400, top: 10 }, { left: 0, top: 10 })).toEqual({ x: 400, y: 0 });
		expect(desplazamiento({ left: 5, top: 5 }, { left: 5, top: 5 })).toBeNull();
	});

	it('se dispara con ~20 % de la pieza a la vista y sin librerías de animación', () => {
		expect(UMBRAL).toBeCloseTo(0.2, 1);
		expect(movimientoFuente).not.toMatch(/from ['"]animejs|gsap|addEventListener\(['"]scroll/);
	});
});

describe('las láminas ya traen su estado final', () => {
	it('Myria: nueve bloques, decorativos', () => {
		const { body } = render(ArteMyria);
		expect(body).toContain('aria-hidden="true"');
		expect(body.match(/data-cubo/g)).toHaveLength(9);
	});

	it('Eidos: el lienzo completo, trazo a trazo', () => {
		const { body } = render(ArteEidos);
		expect(body.match(/data-trazo/g)!.length).toBeGreaterThanOrEqual(5);
		expect(body).toContain('data-relleno');
	});

	it('Kinetra: la figura espera al final de la curva', () => {
		const { body } = render(ArteKinetra);
		expect(body).toContain('data-curva');
		expect(body).toMatch(/data-figura[^>]*transform="translate\(433 82\)"/);
	});
});

describe('tarjetas de juegos', () => {
	it('sin filtro se ven las tres, con su partida real y la imagen en diferido', () => {
		const { body } = render(Tarjetas, { props: { lista: experiencias } });
		expect(body).not.toMatch(/\shidden[=\s>]/);
		for (const e of experiencias) expect(body).toContain(`href="${e.accion.href}"`);
		expect(body.match(/loading="lazy"/g)).toHaveLength(3);
		expect(body).toContain('width="800" height="380"');
	});

	it('con filtro esconde las que no tocan, sin cambiar el orden', () => {
		const { body } = render(Tarjetas, {
			props: { lista: experiencias, visibles: new Set(['vuelta-al-faro']) }
		});
		expect(body.match(/\shidden[=\s>]/g)).toHaveLength(2);
		expect(body.indexOf('Construye')).toBeLessThan(body.indexOf('Vuelta al Faro'));
	});
});

describe('portada «Despertar» sin JavaScript', () => {
	it('el título y las dos acciones están en el HTML', () => {
		expect(portada).toMatch(/<h1[^>]*>Crea cosas\.<br[^>]*><em[^>]*>Entra a mundos\.<\/em><\/h1>/);
		expect(portada).toContain('href="/essia/"');
		expect(portada).toContain('href="/games/"');
	});

	it('cada capítulo enlaza su destino real', () => {
		for (const href of ['/myria/jugar', '/eidos/', '/essia/', '/kinetra/']) {
			expect(portada, href).toContain(`href="${href}"`);
		}
		for (const e of experiencias) expect(portada).toContain(`href="${e.accion.href}"`);
	});

	it('los capítulos van en orden: Myria, ESSIA/Eidos, Kinetra, Juegos y la comunidad', () => {
		const orden = ['id="myria"', 'id="crear"', 'id="kinetra"', 'id="juegos"', 'id="comunidad"'].map(
			(id) => portada.indexOf(id)
		);
		expect(orden.every((n) => n > 0)).toBe(true);
		expect([...orden].sort((a, b) => a - b)).toEqual(orden);
	});

	it('el título solo desplaza la línea de acento, y no con movimiento reducido', () => {
		expect(portadaFuente).toMatch(
			/@media \(prefers-reduced-motion: no-preference\) \{\s*h1 em \{\s*animation: acento 420ms/
		);
	});

	it('no carga el juego, el editor ni capturas pesadas en la portada', () => {
		expect(portada).not.toMatch(/\.webp|<video|<canvas|<iframe/);
	});
});

describe('/games/ sin JavaScript', () => {
	it('muestra las tres fichas y el recuento, sin un filtro roto', () => {
		expect(juegos).toMatch(/<h1[^>]*>Juega <em[^>]*>a tu manera\.<\/em><\/h1>/);
		expect(juegos).toMatch(/<div class="filtros[^"]*"[^>]*hidden/);
		expect(juegos).toContain('3 experiencias');
		for (const e of experiencias) expect(juegos).toContain(`href="${e.accion.href}"`);
		expect(juegos).not.toMatch(/data-tarjeta[^>]*\shidden[=\s>]/);
	});

	it('el filtro dice Todos, Creatividad, Estrategia y Carreras', () => {
		for (const t of ['Todos', 'Creatividad', 'Estrategia', 'Carreras']) expect(juegos).toContain(t);
	});
});
