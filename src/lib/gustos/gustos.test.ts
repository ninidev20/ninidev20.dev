import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Base, Orden } from '#lib/cuenta/cuentas.ts';
import { Gustos } from './gustos';
import { favoritosPrimero } from './mios.svelte';

let db: DatabaseSync, g: Gustos, t: number;
/** D1 de mentira sobre SQLite de verdad. */
function base(): Base {
	const orden = (sql: string, v: unknown[] = []): Orden => ({
		bind: (...x) => orden(sql, x),
		first: async <T>() => (db.prepare(sql).get(...(v as string[])) as T) ?? null,
		all: async <T>() => ({ results: db.prepare(sql).all(...(v as string[])) as T[], meta: {} }),
		run: async () => ({ results: [], meta: { changes: Number(db.prepare(sql).run(...(v as string[])).changes) } })
	});
	return { prepare: (s) => orden(s), batch: async (o) => { for (const x of o) await x.run(); } };
}
const A = 'a'.repeat(32), B = 'b'.repeat(32);
const total = async () => ((t += 60_001), g.cuantos());

beforeEach(() => {
	db = new DatabaseSync(':memory:');
	t = 1e12;
	g = new Gustos(base(), () => t);
});

describe('likes', () => {
	it('uno por aparato, y se puede quitar', async () => {
		expect(await g.gusto(null, 'noctara', true, A)).toBe(1);
		expect(await g.gusto(null, 'noctara', true, A)).toBe(1);
		expect(await g.gusto(null, 'noctara', true, B)).toBe(2);
		expect(await g.gusto(null, 'noctara', false, A)).toBe(1);
		expect(await g.gusto(null, 'noctara', false, A)).toBe(1);
		expect(await total()).toEqual({ noctara: 1 });
		await g.gusto(null, 'noctara', false, B);
		expect(await total()).toEqual({});
	});
	it('no guarda la marca, ni deja ver que dos likes son del mismo aparato', async () => {
		await g.gusto(null, 'noctara', true, A);
		await g.gusto(null, 'heliara', true, A);
		const [x, y] = db.prepare('SELECT quien FROM gustos').all() as { quien: string }[];
		expect(x.quien).not.toBe(y.quien);
		expect(x.quien + y.quien).not.toContain(A);
	});
	it('con cuenta vale el de la cuenta y el del aparato se va', async () => {
		await g.gusto(null, 'noctara', true, A);
		expect(await g.gusto('ana', 'noctara', true, A)).toBe(1);
		expect(await g.gusto('ana', 'noctara', true, B)).toBe(1);
		expect(await g.gusto('ana', 'noctara', false, A)).toBe(0);
	});
	it('rechaza juegos que no existen y marcas raras', async () => {
		await expect(g.gusto(null, 'otro', true, A)).rejects.toThrow('No conocemos');
		for (const m of [undefined, '', 'corta', `${A}a`, 7]) await expect(g.gusto(null, 'noctara', true, m)).rejects.toThrow('aparato');
	});
});

describe('con cuenta', () => {
	it('al entrar, lo del aparato pasa a la cuenta sin contarse dos veces', async () => {
		await g.gusto(null, 'noctara', true, A);
		await g.gusto('ana', 'noctara', true, B);
		await g.gusto(null, 'heliara', true, A);
		expect(await total()).toEqual({ noctara: 2, heliara: 1 });
		const m = await g.juntar('ana', { gustos: ['noctara', 'heliara', 'nada'], favoritos: ['aevora', 3], marca: A });
		expect({ ...m, gustos: m.gustos.sort() }).toEqual({ gustos: ['heliara', 'noctara'], favoritos: ['aevora'] });
		expect(await total()).toEqual({ noctara: 1, heliara: 1 });
		await g.juntar('ana', { gustos: ['noctara'], favoritos: ['aevora'], marca: A });
		expect(await total()).toEqual({ noctara: 1, heliara: 1 });
	});
	it('los favoritos son de cada quien', async () => {
		await g.favorito('ana', 'myria', true);
		await g.favorito('ana', 'myria', true);
		await g.favorito('beto', 'noctara', true);
		expect((await g.mios('ana')).favoritos).toEqual(['myria']);
		await g.favorito('ana', 'myria', false);
		expect((await g.mios('ana')).favoritos).toEqual([]);
		expect((await g.mios('beto')).favoritos).toEqual(['noctara']);
		await expect(g.juntar('ana', { gustos: 'x' as unknown, favoritos: null })).resolves.toEqual({ gustos: [], favoritos: [] });
	});
	it('al borrar la cuenta se van sus likes y sus favoritos, y el total baja', async () => {
		await g.gusto('ana', 'noctara', true, null);
		await g.gusto('beto', 'noctara', true, null);
		await g.favorito('ana', 'noctara', true);
		await g.borrar('ana');
		expect(await g.mios('ana')).toEqual({ gustos: [], favoritos: [] });
		expect(await total()).toEqual({ noctara: 1 });
	});
});

it('los favoritos salen primero, sin revolver lo demás', () => {
	const l = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
	expect(favoritosPrimero(l, ['d', 'b']).map((x) => x.id)).toEqual(['b', 'd', 'a', 'c']);
	expect(favoritosPrimero(l, []).map((x) => x.id)).toEqual(['a', 'b', 'c', 'd']);
});
