import { existsSync, statSync } from 'node:fs';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import QuienEsNini from './QuienEsNini.svelte';

const { body } = render(QuienEsNini);

describe('quién es Nini', () => {
	it('presenta a la mascota y a quien está detrás, y lleva a la historia', () => {
		expect(body).toMatch(/<h2[^>]*>¿Quién es <em[^>]*>Nini\?<\/em><\/h2>/);
		expect(body).toContain('Nini es la mascota');
		expect(body).toContain('Y yo soy NiniDev20');
		expect(body).toContain('href="/acerca"');
	});

	it('la ilustración existe, pesa poco y no frena la primera carga', () => {
		const rutas = new Set(body.match(/\/anime\/[\w-]+\.webp/g));
		expect(rutas.size).toBe(3);
		for (const r of rutas) {
			expect(existsSync(`static${r}`), r).toBe(true);
			expect(statSync(`static${r}`).size, r).toBeLessThan(170_000);
		}
		expect(body).toMatch(/<img [^>]*loading="lazy"/);
	});

	it('NiniDev20 y R. Sanjur no se mezclan', () => {
		expect(body).not.toMatch(/sanjur/i);
	});
});
