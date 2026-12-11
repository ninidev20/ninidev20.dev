import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { discord, repo } from '../sitio';
import Despertar from './Despertar.svelte';

const { body } = render(Despertar);

describe('escena 1: Despertar', () => {
	it('es una sección con nombre, etiquetada por su titular', () => {
		expect(body).toMatch(/<section[^>]*id="despertar"[^>]*aria-labelledby="despertar-titulo"/);
		expect(body).toMatch(/<h1[^>]*id="despertar-titulo"/);
		expect(body.match(/<h1/g)).toHaveLength(1);
	});

	it('trae el titular y la presentación en el HTML, sin depender de JS', () => {
		expect(body).toContain('Un laboratorio open source para experimentar, construir y compartir.');
		expect(body).toContain('Ricardo Sanjur');
		expect(body).toContain('NiniDev20');
	});

	it('teclea nini.wake() letra por letra, oculto a lectores de pantalla', () => {
		const consola = body.match(/<p class="consola[^"]*"[^>]*>[\s\S]*?<\/p>/)?.[0] ?? '';
		expect(consola).toContain('aria-hidden="true"');
		const letras = [...consola.matchAll(/<span class="tecla[^"]*"[^>]*>([^<]*)<\/span>/g)].map(
			(m) => m[1]
		);
		expect(letras.join('')).toBe('nini.wake()');
	});

	it('incrusta a Nini por capas como decoración', () => {
		expect(body).toMatch(/<svg [^>]*aria-hidden="true"/);
		expect(body).toContain('id="nini-ojo-izq"');
		expect(body).toContain('id="nini-anillo-frente"');
	});

	it('invita al Discord y al repo mientras llegan las demás escenas', () => {
		expect(body).toContain(`href="${discord}"`);
		expect(body).toContain(`href="${repo}"`);
	});
});
