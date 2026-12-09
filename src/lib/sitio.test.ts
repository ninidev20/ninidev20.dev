import { describe, expect, it } from 'vitest';
import { discord, redes, repo } from './sitio';

describe('enlaces del sitio', () => {
	it('usa la invitación permanente de Discord', () => {
		expect(discord).toBe('https://discord.gg/rSGZqsykDk');
	});

	it('enlaza al repo público de la web', () => {
		expect(repo).toBe('https://github.com/ninidev20/ninidev20.dev');
	});

	it('incluye todas las redes de la spec, todas por https', () => {
		const nombres = redes.map((r) => r.nombre);
		expect(nombres).toEqual([
			'GitHub',
			'YouTube',
			'Twitch',
			'Instagram',
			'TikTok',
			'X',
			'Reddit',
			'LinkedIn'
		]);
		for (const r of redes) {
			expect(r.url.startsWith('https://')).toBe(true);
		}
	});

	it('no enlaza nada de R. Sanjur', () => {
		const todo = [discord, repo, ...redes.map((r) => r.url)].join(' ');
		expect(todo).not.toMatch(/rsanjur/i);
	});
});
