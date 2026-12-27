import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import NiniAnimada, { duracionDespertar } from './NiniAnimada.svelte';
import quien from './QuienEsNini.svelte?raw';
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

	it('la sección «Quién es Nini» la muestra, sin pedir una imagen a la red', () => {
		const arte = quien.match(/<div[\s]+class="nini-viva[\s\S]*?<\/section>/)?.[0] ?? '';
		expect(arte).toContain('<NiniAnimada />');
		expect(arte).not.toContain('<img');
	});

	it('ya no va dentro del recuadro «fig. 01 / nini»', () => {
		expect(portada).not.toMatch(/FIG\. 01/i);
		expect(portada).not.toContain('class="cruz');
	});

	it('el mouse o un toque la despiertan otra vez, sin reiniciarla a medias', () => {
		const arte = quien.match(/<div[\s]+class="nini-viva[\s\S]*?<\/section>/)?.[0] ?? '';
		expect(arte).toContain('onpointerenter={despertarOtraVez}');
		expect(arte).toContain('onpointerdown={despertarOtraVez}');
		expect(arte).toMatch(/\{#key vuelta\}\s*<NiniAnimada \/>\s*\{\/key\}/);
		expect(quien).toContain('if (despertando');
		expect(quien).toContain('prefers-reduced-motion: reduce');
		expect(duracionDespertar).toBeGreaterThan(2000);
	});
});
