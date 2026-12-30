import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import {
	barra,
	contarExperiencias,
	destinos,
	experiencias,
	filtrar,
	pie
} from './destinos';
import { rutasDePaginas } from './sitio';
import Comunidad from './portada/Comunidad.svelte';

/** Rutas que sirve esta web (las demás de ninidev20.dev las sirve otro Worker y van marcadas). */
const rutasPropias = rutasDePaginas(Object.keys(import.meta.glob('/src/routes/**/+page.svelte')));

/** Rutas de ninidev20.dev que sirve otro Worker y se comprobaron en vivo (2026-12-17). */
const deOtroWorker = ['/eidos/', '/kinetra/', '/myria/', '/myria/explorar', '/myria/mundos', '/myria/partida', '/aevora/', '/noctara/', '/pumzaka/', '/heliara/', '/zadkira/', '/villamona/'];

const todos = [
	...Object.values(destinos).map((d) => d.href),
	...experiencias.map((e) => e.accion.href)
];

describe('barra global', () => {
	it('separa intenciones: Recreo · ESSIA · Comunidad · Amigos', () => {
		expect(barra.map((b) => [b.texto, b.href])).toEqual([
			['Recreo', '/recreo/'],
			['ESSIA', '/essia/'],
			['Comunidad', '/#comunidad'],
			['Amigos', '/amigos'],
			['Tu cuenta', '/cuenta']
		]);
	});

	it('no pone productos como pestaña global', () => {
		const textos = barra.map((b) => b.texto).join(' ');
		expect(textos).not.toMatch(/Eidos|Kinetra|Myria|Aevora/);
	});

	it('el pie conserva Proyectos, Crea con nosotros, Acerca de, Términos y Privacidad', () => {
		expect(pie.map((p) => p.href)).toEqual(['/proyectos', '/crea-con-nosotros', '/acerca', '/terminos', '/privacidad']);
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

	it('todo enlace es una ruta del dominio o una dirección completa', () => {
		for (const href of todos) {
			expect(href.startsWith('/') || href.startsWith('https://')).toBe(true);
		}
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
