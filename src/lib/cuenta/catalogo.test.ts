import { describe, expect, it } from 'vitest';
import { catalogo, volverA } from './catalogo';

const va = (q: string) => volverA(new URLSearchParams(q))?.jugar;

describe('volver al juego después de entrar', () => {
	it('cada juego del catálogo vuelve a su dirección, siempre dentro del sitio', () => {
		for (const j of catalogo) {
			expect(va(`volver=${j.id}`)).toBe(j.jugar);
			expect(new URL(j.jugar, 'https://ninidev20.dev').origin).toBe('https://ninidev20.dev');
			expect(j.jugar).toMatch(/^\/[a-z]/);
		}
	});
	it('no acepta direcciones, ni de afuera ni de aquí', () => {
		for (const x of ['', 'https://malo.example', '//malo.example', '/\\malo.example', 'javascript:alert(1)', '/zadkira/', 'zadkira/../..', 'Zadkira', 'constructor']) expect(va(`volver=${encodeURIComponent(x)}`)).toBeUndefined();
		expect(va('')).toBeUndefined();
	});
	it('si vino a comprar o vuelve de pagar, eso va primero', () => {
		expect(va('volver=noctara&comprar=noctara')).toBeUndefined();
		expect(va('volver=noctara&gracias=noctara')).toBeUndefined();
	});
});
