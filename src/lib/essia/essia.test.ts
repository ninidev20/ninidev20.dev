import { existsSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'svelte/server';
import Essia from '../../routes/essia/+page.svelte';
import { horizonte } from './instrumentos';

vi.mock('$app/state', () => ({ page: { url: new URL('https://ninidev20.dev/essia/') } }));

const { body, head } = render(Essia);

describe('/essia/ sin JavaScript', () => {
	it('lleva a las dos herramientas que ya se usan', () => {
		expect(body).toMatch(/<h1[^>]*>ESSIA<em[^>]*>, la esencia de crear\.<\/em><\/h1>/);
		for (const h of ['/eidos/', '/kinetra/']) expect(body).toContain(`href="${h}"`);
	});

	it('lo que no existe todavía no tiene enlace que prometa abrirlo', () => {
		expect(body).toContain('todavía no se han empezado');
		for (const i of horizonte) {
			expect(body).toContain(i.nombre);
			expect(body).not.toContain(`href="/${i.id}`);
		}
	});

	it('se comparte con su propia imagen', () => {
		expect(head).toContain('https://ninidev20.dev/essia-og.png');
		expect(existsSync('static/essia-og.png')).toBe(true);
	});
});
