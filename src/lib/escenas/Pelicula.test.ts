import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Pelicula from './Pelicula.svelte';
import { proyectos } from '#lib/proyectos.ts';

const { body } = render(Pelicula);

/** Texto visible de un fragmento de HTML, sin etiquetas ni espacios de más. */
function texto(html: string): string {
	return html
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

function escena(id: string): string {
	const inicio = body.indexOf(`id="${id}"`);
	expect(inicio, `falta la escena #${id}`).toBeGreaterThan(-1);
	const fin = body.indexOf('</section>', inicio);
	return body.slice(inicio, fin);
}

describe('la película de Inicio', () => {
	it('cuenta la película en orden: escenas 1 a 6', () => {
		const ids = [...body.matchAll(/<section[^>]*\sid="([^"]+)"/g)].map((m) => m[1]);
		expect(ids).toEqual(['despertar', 'con-quien', 'todo-abierto', 'nadie-fuera', 'pilares', 'la-prueba']);
	});

	it('tiene un solo h1 y cada escena se nombra con su h2', () => {
		expect(body.match(/<h1/g)).toHaveLength(1);
		for (const id of ['con-quien', 'todo-abierto', 'nadie-fuera', 'pilares', 'la-prueba']) {
			expect(body).toMatch(
				new RegExp(`<section[^>]*id="${id}"[^>]*aria-labelledby="${id}-titulo"`)
			);
			expect(body).toMatch(new RegExp(`<h2[^>]*id="${id}-titulo"`));
		}
	});

	it('no repite ningún id', () => {
		const ids = [...body.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
		expect(new Set(ids).size).toBe(ids.length);
	});
});

describe('escena 2: ¿Con quién hablas de esto?', () => {
	const html = escena('con-quien');

	it('lo dice con el texto del Acerca de', () => {
		expect(texto(html)).toContain('¿Con quién hablas de esto?');
		expect(texto(html)).toContain('sin que te miren raro');
	});

	it('cuenta algo técnico y los amigos responden «??»', () => {
		const mensajes = [
			...html.matchAll(/<li class="mensaje ([a-z]+)[^"]*"[^>]*>([\s\S]*?)<\/li>/g)
		].map((m) => ({ quien: m[1], texto: texto(m[2]) }));
		expect(mensajes.length).toBeGreaterThanOrEqual(4);
		expect(mensajes.filter((m) => m.quien === 'mio').length).toBeGreaterThanOrEqual(2);
		const respuestas = mensajes.filter((m) => m.quien === 'otro');
		expect(respuestas.length).toBeGreaterThanOrEqual(2);
		for (const r of respuestas) expect(r.texto).toMatch(/\?\?$/);
	});
});

describe('escena 3: Todo abierto', () => {
	const html = escena('todo-abierto');

	it('dice que lo que se paga es el servicio, no el programa', () => {
		expect(texto(html)).toContain('Todo el software, abierto.');
		expect(texto(html)).toContain('Lo que se paga es el servicio');
	});

	it('muestra bloques de código con candado, como decoración', () => {
		const bloques = html.match(/<li class="bloque[\s\S]*?<\/li>/g) ?? [];
		expect(bloques.length).toBe(3);
		for (const b of bloques) {
			expect(b).toContain('<pre');
			expect(b).toMatch(/class="candado[^"]*"/);
		}
		expect(html).toMatch(/<ul class="bloques[^"]*"[^>]*aria-hidden="true"/);
	});
});

describe('escena 4: Nadie se queda fuera', () => {
	const html = escena('nadie-fuera');

	it('lo dice con el texto del Acerca de', () => {
		expect(texto(html)).toContain('Nadie se queda fuera.');
		expect(texto(html)).toContain('Ni por dinero ni por tener una computadora lenta.');
	});

	it('dibuja la red de píxeles como decoración', () => {
		expect(html).toMatch(/<svg[^>]*class="red[^"]*"[^>]*aria-hidden="true"/);
		expect((html.match(/<rect /g) ?? []).length).toBeGreaterThanOrEqual(8);
		expect((html.match(/<line /g) ?? []).length).toBeGreaterThanOrEqual(8);
	});
});

describe('escena 5: Construir, aprender, divertirse', () => {
	const html = escena('pilares');

	it('presenta los tres pilares en orden', () => {
		const titulos = [...html.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/g)].map((m) => texto(m[1]));
		expect(titulos).toEqual(['Construimos', 'Aprendemos', 'Nos divertimos']);
	});

	it('cierra invitando a quien sea que le guste crear', () => {
		expect(texto(html)).toContain('Si te gusta crear, este es tu lugar.');
	});
});

describe('escena 6: La prueba', () => {
	const html = escena('la-prueba');

	it('muestra cada proyecto público con su repo y, si lo tiene, el enlace en vivo', () => {
		for (const p of proyectos) {
			expect(texto(html)).toContain(p.titulo);
			expect(html).toContain(`href="${p.repo}"`);
			if (p.demo) expect(html).toContain(`href="${p.demo}"`);
		}
	});

	it('enlaza Myria y Eidos en vivo', () => {
		expect(html).toContain('href="https://myria.ninidev20.dev"');
		expect(html).toContain('href="https://eidos.essia.ninidev20.dev"');
	});

	it('lleva a la página de proyectos', () => {
		expect(html).toContain('href="/proyectos"');
	});
});
