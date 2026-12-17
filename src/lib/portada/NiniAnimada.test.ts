import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import NiniAnimada from './NiniAnimada.svelte';
import portada from '../../routes/+page.svelte?raw';

const { body } = render(NiniAnimada);

describe('Nini animada en la portada', () => {
	it('incrusta el SVG de Nini por capas, como decoración', () => {
		expect(body).toMatch(/<div class="nini-animada[^"]*"[^>]*aria-hidden="true"/);
		expect(body).toMatch(/<svg [^>]*aria-hidden="true"/);
		for (const capa of ['nini-ojo-izq', 'nini-ojo-der', 'nini-anillo-frente', 'nini-destello']) {
			expect(body).toContain(`id="${capa}"`);
		}
	});

	it('teclea nini.wake() letra por letra', () => {
		const letras = [...body.matchAll(/<span class="tecla[^"]*"[^>]*>([^<]*)<\/span>/g)].map(
			(m) => m[1]
		);
		expect(letras.join('')).toBe('nini.wake()');
	});

	it('la portada la muestra en la bienvenida, sin pedir una imagen a la red', () => {
		const arte = portada.match(/<div class="heroe-arte[\s\S]*?<\/section>/)?.[0] ?? '';
		expect(arte).toContain('<NiniAnimada />');
		expect(arte).not.toContain('<img');
	});
});
