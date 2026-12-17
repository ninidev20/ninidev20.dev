import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import {
	barra,
	contarExperiencias,
	destacados,
	destinos,
	experiencias,
	filtrar,
	pie
} from './destinos';
import { rutasDePaginas } from './sitio';
import TarjetaDestacado from './portada/TarjetaDestacado.svelte';
import Comunidad from './portada/Comunidad.svelte';

/** Rutas que sirve esta web (las demás de ninidev20.dev las sirve otro Worker y van marcadas). */
const rutasPropias = rutasDePaginas(Object.keys(import.meta.glob('/src/routes/**/+page.svelte')));

/** Rutas de ninidev20.dev que sirve otro Worker y se comprobaron en vivo (2026-12-17). */
const deOtroWorker = ['/essia/', '/eidos/', '/myria/', '/myria/explorar', '/myria/jugar', '/myria/partida'];

const todos = [
	...Object.values(destinos).map((d) => d.href),
	...destacados.flatMap((d) => [d.accion.href, d.codigo]),
	...experiencias.map((e) => e.accion.href)
];

describe('barra global', () => {
	it('separa intenciones: Herramientas · Juegos · Comunidad', () => {
		expect(barra.map((b) => [b.texto, b.href])).toEqual([
			['Herramientas', '/essia/'],
			['Juegos', '/games/'],
			['Comunidad', '/#comunidad']
		]);
	});

	it('no pone productos como pestaña global', () => {
		const textos = barra.map((b) => b.texto).join(' ');
		expect(textos).not.toMatch(/Eidos|Kinetra|Myria|Aevora/);
	});

	it('el pie conserva Proyectos, Crea con nosotros y Acerca de', () => {
		expect(pie.map((p) => p.href)).toEqual(['/proyectos', '/crea-con-nosotros', '/acerca']);
	});
});

describe('sin enlaces muertos', () => {
	it('cada ruta interna existe aquí o la sirve otro Worker y va marcada como externa', () => {
		for (const d of [...Object.values(destinos), ...barra]) {
			if (!d.href.startsWith('/')) continue;
			const ruta = d.href.split(/[?#]/)[0];
			if (deOtroWorker.includes(ruta)) {
				expect(d.externo, d.href).toBe(true);
			} else {
				expect(rutasPropias, d.href).toContain(ruta);
			}
		}
	});

	it('no enlaza rutas que hoy dan 404 ni a Aevora', () => {
		for (const href of todos) {
			expect(href).not.toMatch(/\/kinetra\/?$|aevora/i);
			expect(href.startsWith('/') || href.startsWith('https://')).toBe(true);
		}
	});

	it('el código de cada destacado está en un repo público de ninidev20', () => {
		expect(destacados.map((d) => d.codigo)).toEqual([
			'https://github.com/ninidev20/myria',
			'https://github.com/ninidev20/essia-eidos',
			'https://github.com/ninidev20/essia-kinetra'
		]);
	});
});

describe('destacados de la portada', () => {
	it('son tres, con estado y acción', () => {
		expect(destacados.map((d) => d.nombre)).toEqual(['Myria', 'Eidos', 'Kinetra']);
		for (const d of destacados) {
			expect(d.estado).toBeTruthy();
			expect(d.accion.texto).toBeTruthy();
		}
	});

	it('Eidos y Kinetra abren sus apps publicadas', () => {
		expect(destacados.find((d) => d.id === 'eidos')!.accion.href).toBe('/eidos/');
		expect(destacados.find((d) => d.id === 'kinetra')!.accion.href).toBe(
			'https://kinetra.essia.ninidev20.dev/'
		);
	});

	it('la tarjeta marca el arte conceptual y carga la imagen en diferido', () => {
		const { body } = render(TarjetaDestacado, { props: { d: destacados[0] } });
		expect(body).toContain('Arte conceptual');
		expect(body).toContain('loading="lazy"');
		expect(body).toContain('rel="external"');
		expect(body).toContain('href="https://github.com/ninidev20/myria"');
	});
});

describe('catálogo de juegos', () => {
	it('tiene las tres experiencias de Myria, una por categoría', () => {
		expect(experiencias.map((e) => [e.nombre, e.categoria])).toEqual([
			['Construye en 3 minutos', 'creatividad'],
			['Buscaminas cooperativo 3D', 'estrategia'],
			['Vuelta al Faro', 'carreras']
		]);
	});

	it('cada ficha abre su partida real en Myria', () => {
		expect(experiencias.map((e) => e.accion.href)).toEqual([
			'/myria/partida?j=construye',
			'/myria/partida?j=buscaminas',
			'/myria/partida?j=vuelta-al-faro'
		]);
		for (const e of experiencias) {
			expect(e.accion.texto).toBe('Jugar');
			expect(e.accion.externo).toBe(true);
		}
	});

	it('filtra por categoría y «todas» muestra todo', () => {
		expect(filtrar(experiencias, 'todas')).toHaveLength(3);
		expect(filtrar(experiencias, 'carreras').map((e) => e.id)).toEqual(['vuelta-al-faro']);
	});

	it('cuenta en singular y plural', () => {
		expect(contarExperiencias(1)).toBe('1 experiencia');
		expect(contarExperiencias(3)).toBe('3 experiencias');
	});
});

describe('comunidad', () => {
	it('es el destino de la barra y lleva a Discord y a Crea con nosotros', () => {
		const { body } = render(Comunidad);
		expect(body).toContain('id="comunidad"');
		expect(body).toContain('href="https://discord.gg/rSGZqsykDk"');
		expect(body).toContain('href="/crea-con-nosotros"');
	});
});
