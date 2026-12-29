import { describe, expect, it } from 'vitest';
import { aProyecto, proyectos } from './proyectos';

const valido = (extra = '') =>
	`---\ntitulo: Mi web\nresumen: La casa de todo.\nestado: En obra\nrepo: https://github.com/ninidev20/web\norden: 2\n${extra}---\n`;

describe('aProyecto', () => {
	it('convierte un archivo en proyecto usando el nombre como slug', () => {
		expect(aProyecto('/src/content/proyectos/mi-web.md', valido())).toEqual({
			slug: 'mi-web',
			titulo: 'Mi web',
			resumen: 'La casa de todo.',
			estado: 'En obra',
			repo: 'https://github.com/ninidev20/web',
			demo: undefined,
			orden: 2
		});
	});

	it('exige un repo público de GitHub: sin repo no hay proyecto', () => {
		const sinRepo = '---\ntitulo: X\nresumen: Y\nestado: En obra\n---\n';
		expect(() => aProyecto('/x.md', sinRepo)).toThrow(/repo/);
	});

	it('rechaza estados que no existen', () => {
		const md = valido().replace('En obra', 'Pronto');
		expect(() => aProyecto('/x.md', md)).toThrow(/estado/);
	});
});

describe('proyectos del sitio', () => {
	it('incluye los proyectos públicos en orden', () => {
		expect(proyectos.map((p) => [p.slug, p.estado])).toEqual([
			['ninidev20-dev', 'En obra'],
			['essia', 'En obra'],
			['essia-eidos', 'En obra'],
			['heliara', 'En obra'],
			['zadkira', 'En obra'],
			['villamona', 'En obra'],
			['pumzaka', 'En obra'],
			['noctara', 'En obra'],
			['aevora', 'Próximamente'],
			['myria', 'Próximamente']
		]);
		expect(proyectos[0].repo).toBe('https://github.com/ninidev20/ninidev20.dev');
		expect(proyectos[1].repo).toBe('https://github.com/ninidev20/ninidev20.dev');
		expect(proyectos[1].demo).toBe('https://ninidev20.dev/essia/');
		expect(proyectos[2].repo).toBe('https://github.com/ninidev20/essia-eidos');
		expect(proyectos[2].demo).toBe('https://ninidev20.dev/eidos/');
		expect(proyectos[9].repo).toBe('https://github.com/ninidev20/myria');
		// Mientras viene pronto no se enlaza en vivo.
		expect(proyectos[9].demo).toBeUndefined();
	});
});
