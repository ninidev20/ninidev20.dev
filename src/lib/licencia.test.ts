import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { repo } from './sitio';

const leer = (ruta: string) => readFileSync(new URL(`../../${ruta}`, import.meta.url), 'utf8');

describe('licencia (AGPL-3.0-or-later, decisión de Ricardo del 2026-12-11)', () => {
	it('package.json declara AGPL-3.0-or-later', () => {
		expect(JSON.parse(leer('package.json')).license).toBe('AGPL-3.0-or-later');
	});

	it('LICENSE trae el texto completo de la GNU AGPL v3', () => {
		const texto = leer('LICENSE');
		expect(texto).toMatch(/^GNU AFFERO GENERAL PUBLIC LICENSE\s+Version 3, 19 November 2007/);
		expect(texto).toContain('13. Remote Network Interaction');
		expect(texto).toContain('END OF TERMS AND CONDITIONS');
	});

	it('la web enlaza su código fuente, como pide la AGPL para apps en red', () => {
		expect(repo).toBe('https://github.com/ninidev20/ninidev20.dev');
		expect(leer('src/routes/+layout.svelte')).toContain('href={repo}');
	});
});
