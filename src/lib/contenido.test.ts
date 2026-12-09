import { describe, expect, it } from 'vitest';
import { leerFrontmatter } from './contenido';

describe('leerFrontmatter', () => {
	it('separa los metadatos del cuerpo', () => {
		const md = '---\ntitulo: Hola\nestado: En obra\n---\n\nCuerpo del texto.\n';
		expect(leerFrontmatter(md)).toEqual({
			datos: { titulo: 'Hola', estado: 'En obra' },
			cuerpo: 'Cuerpo del texto.'
		});
	});

	it('respeta los dos puntos dentro del valor y quita comillas', () => {
		const md = '---\nrepo: "https://github.com/ninidev20/x"\nresumen: Uno: dos\n---\n';
		expect(leerFrontmatter(md).datos).toEqual({
			repo: 'https://github.com/ninidev20/x',
			resumen: 'Uno: dos'
		});
	});

	it('acepta finales de línea de Windows', () => {
		const md = '---\r\ntitulo: A\r\n---\r\nB';
		expect(leerFrontmatter(md)).toEqual({ datos: { titulo: 'A' }, cuerpo: 'B' });
	});

	it('falla si no hay bloque de metadatos', () => {
		expect(() => leerFrontmatter('Sin metadatos')).toThrow(/metadatos/);
	});
});
