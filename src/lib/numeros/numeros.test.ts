import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Base, Orden } from '#lib/cuenta/cuentas.ts';
import { juegos } from '#lib/juegos.ts';
import { diaDe, MINIMO, SALIDA, ultimosDias } from './comun';
import { esDueno, leerAviso, Numeros } from './numeros';

/** D1 de mentira sobre SQLite de verdad. */
function base(): Base {
	const db = new DatabaseSync(':memory:');
	const orden = (sql: string, v: unknown[] = []): Orden => ({
		bind: (...x) => orden(sql, x),
		first: async <T>() => (db.prepare(sql).get(...(v as string[])) as T) ?? null,
		all: async <T>() => ({ results: db.prepare(sql).all(...(v as string[])) as T[], meta: {} }),
		run: async () => ({ results: [], meta: { changes: Number(db.prepare(sql).run(...(v as string[])).changes) } })
	});
	return { prepare: (s) => orden(s), batch: async (o) => { for (const x of o) await x.run(); } };
}
/** 28 dic 2026, 9 de la noche en Panamá: en Londres ya es 29. */
const NOCHE = Date.UTC(2026, 11, 29, 2);
const MIN = 60_000;
let t: number, n: Numeros;
beforeEach(() => {
	t = NOCHE;
	n = new Numeros(base(), () => t);
});
const aviso = (juego = 'heliara', cambio = {}) => ({ juego, jugando: true, persona: true, partidas: 1, ...cambio });
const de = async (id: string) => (await n.resumen()).juegos.find((j) => j.id === id)!;

describe('lo que llega de afuera', () => {
	it('solo pasa la forma exacta, de un juego que existe', () => {
		expect(leerAviso('heliara 1 1 2')).toEqual({ juego: 'heliara', jugando: true, persona: true, partidas: 2 });
		for (const j of juegos) expect(leerAviso(`${j.id} 1 0 0`), j.id).not.toBeNull();
		for (const x of ['', 'otro 1 1 1', 'heliara 1 1', 'heliara 1 1 21', 'heliara 1 1 -1', 'heliara 2 1 1', 'heliara 0 1 1', 'heliara 1 1 1 1', "heliara' 1 1 1"]) expect(leerAviso(x), x).toBeNull();
	});
	it('la página de números es solo para una cuenta', async () => {
		expect(await esDueno('ana', createHash('sha256').update('ana').digest('base64url'))).toBe(true);
		expect(await esDueno('ana')).toBe(false);
	});
});

describe('contar', () => {
	it('suma por día y por juego, con el día de Panamá', async () => {
		await n.sumar(aviso());
		await n.sumar(aviso('heliara', { persona: false, partidas: 3 }));
		await n.sumar(aviso('noctara'));
		t += 4 * 60 * MIN;
		await n.sumar(aviso());
		const r = await n.resumen();
		expect(r.hoy).toBe('2026-12-29');
		expect(r.dias).toEqual([
			{ dia: '2026-12-28', juego: 'heliara', personas: 1, partidas: 4 },
			{ dia: '2026-12-28', juego: 'noctara', personas: 1, partidas: 1 },
			{ dia: '2026-12-29', juego: 'heliara', personas: 1, partidas: 1 }
		]);
		expect(await de('heliara')).toMatchObject({ partidas: 5, desde: '2026-12-28' });
		expect(await de('villamona')).toMatchObject({ ahora: 0, partidas: 0, desde: null });
	});
	it('quien juega y avisa cada cinco minutos sale siempre como una persona, y se va a los cinco de irse', async () => {
		for (let i = 0; i < 6; i++) {
			await n.sumar(aviso('heliara', { persona: !i, partidas: 0 }));
			for (let s = 0; s < 280; s += 20) {
				expect((await de('heliara')).ahora, `${i} ${s}`).toBe(1);
				t += 20_000;
			}
			t = NOCHE + (i + 1) * 5 * MIN;
		}
		t += MIN;
		expect((await de('heliara')).ahora).toBe(0);
	});
	it('un aviso de despedida suma partidas, pero no es alguien jugando', async () => {
		await n.sumar(aviso('zadkira', { jugando: false, persona: false, partidas: 2 }));
		expect(await de('zadkira')).toMatchObject({ ahora: 0, partidas: 2 });
	});
	it('al llegar al tope del día deja de sumar, y al otro día vuelve', async () => {
		n = new Numeros(base(), () => t, 3);
		for (const si of [true, true, true, false, false]) expect(await n.sumar(aviso())).toBe(si);
		expect(await de('heliara')).toMatchObject({ ahora: 3, partidas: 3 });
		expect((await n.publico()).lleno).toBe(true);
		t += 24 * 60 * MIN;
		expect(await n.sumar(aviso())).toBe(true);
	});
});

describe('lo que ve el público', () => {
	it('con poca gente dice las partidas; desde el mínimo, cuántos juegan, y siempre el número de verdad', async () => {
		expect((await n.publico()).publico).toEqual({});
		for (let i = 1; i < MINIMO; i++) await n.sumar(aviso());
		await n.sumar(aviso('zadkira'));
		t += MIN;
		expect((await n.publico()).publico).toEqual({ heliara: { partidas: MINIMO - 1 }, zadkira: { partidas: 1 } });
		await n.sumar(aviso());
		t += MIN;
		expect((await n.publico()).publico.heliara).toEqual({ ahora: MINIMO, partidas: MINIMO });
	});
});

describe('fechas', () => {
	it('los últimos días terminan hoy', () => {
		expect(diaDe(NOCHE)).toBe('2026-12-28');
		expect(ultimosDias('2027-01-02', 4)).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
	});
});

describe('static/latido.js, en el navegador', () => {
	let mandados: { cuerpo: string; o: RequestInit }[], memoria: Map<string, string>, oyen: Record<string, () => void>, estado: number;
	const documento = { visibilityState: 'visible', addEventListener: (e: string, f: () => void) => (oyen[e] = f) };
	const cargar = async (nav = {}) => {
		vi.resetModules();
		vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 Firefox/140', webdriver: false, ...nav });
		return (await import('../../../static/latido.js' as string)) as { SALIDA: string; partida(id: string): void; decir(g: unknown, i?: string): string };
	};
	const cuerpos = () => mandados.map((m) => m.cuerpo);
	beforeEach(() => {
		vi.useFakeTimers({ now: NOCHE });
		mandados = []; memoria = new Map(); oyen = {}; estado = 204;
		documento.visibilityState = 'visible';
		vi.stubGlobal('document', documento);
		vi.stubGlobal('addEventListener', (e: string, f: () => void) => (oyen[e] = f));
		vi.stubGlobal('localStorage', { getItem: (k: string) => memoria.get(k) ?? null, setItem: (k: string, v: string) => memoria.set(k, v) });
		vi.stubGlobal('fetch', async (_: string, o: RequestInit) => (mandados.push({ cuerpo: String(o.body), o }), new Response(null, { status: estado })));
	});
	afterEach(() => (vi.useRealTimers(), vi.unstubAllGlobals()));

	it('avisa al empezar y cada cinco minutos mientras se juega, y todo lo que manda lo entiende el servidor', async () => {
		const m = await cargar();
		m.partida('heliara');
		expect(mandados).toEqual([]);
		await vi.advanceTimersByTimeAsync(5000);
		expect(cuerpos()).toEqual(['heliara 1 1 1']);
		expect(mandados[0].o).toMatchObject({ credentials: 'omit', keepalive: true });
		for (let i = 0; i < 12; i++) { oyen.keydown(); await vi.advanceTimersByTimeAsync(MIN); if (i === 3) m.partida('heliara'); }
		expect(cuerpos()).toEqual(['heliara 1 1 1', 'heliara 1 0 1', 'heliara 1 0 0']);
		for (const c of cuerpos()) expect(leerAviso(c), c).not.toBeNull();
	});
	it('una pestaña escondida o abandonada no cuenta, y al irse avisa las partidas que faltaban', async () => {
		const m = await cargar();
		m.partida('zadkira');
		await vi.advanceTimersByTimeAsync(5000);
		await vi.advanceTimersByTimeAsync(60 * MIN);
		expect(cuerpos()).toEqual(['zadkira 1 1 1']);
		oyen.pointermove();
		await vi.advanceTimersByTimeAsync(MIN);
		m.partida('zadkira');
		documento.visibilityState = 'hidden';
		oyen.visibilitychange();
		oyen.pagehide();
		oyen.keydown();
		await vi.advanceTimersByTimeAsync(60 * MIN);
		expect(cuerpos()).toEqual(['zadkira 1 1 1', 'zadkira 1 0 0', 'zadkira 0 0 1']);
	});
	it('recargar no cuenta dos veces, y al otro día es otra vez la primera', async () => {
		(await cargar()).partida('noctara');
		await vi.advanceTimersByTimeAsync(5000);
		(await cargar()).partida('noctara');
		await vi.advanceTimersByTimeAsync(5000);
		expect(cuerpos()).toEqual(['noctara 1 1 1']);
		vi.setSystemTime(NOCHE + 24 * 60 * MIN);
		(await cargar()).partida('noctara');
		await vi.advanceTimersByTimeAsync(5000);
		expect(cuerpos().at(-1)).toBe('noctara 1 1 1');
	});
	it('no cuenta a quien se salió, a quien pide que no lo sigan ni a los robots', async () => {
		expect((await cargar()).SALIDA).toBe(SALIDA);
		memoria.set(SALIDA, '1');
		(await cargar()).partida('heliara');
		memoria.clear();
		for (const x of [{ globalPrivacyControl: true }, { doNotTrack: '1' }, { webdriver: true }, { userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1)' }]) (await cargar(x)).partida('heliara');
		await vi.advanceTimersByTimeAsync(20 * MIN);
		expect(mandados).toEqual([]);
	});
	it('con el día lleno no vuelve a avisar hasta mañana', async () => {
		estado = 429;
		(await cargar()).partida('heliara');
		await vi.advanceTimersByTimeAsync(5000);
		(await cargar()).partida('pumzaka');
		await vi.advanceTimersByTimeAsync(20 * MIN);
		expect(mandados).toHaveLength(1);
	});
	it('dice lo que hay, y nada cuando no hay', async () => {
		const { decir } = await cargar();
		expect([decir({ ahora: 12, partidas: 900 }), decir({ partidas: 1 }), decir({ partidas: 340 }), decir(undefined), decir({ partidas: 340 }, 'en')]).toEqual(['12 jugando ahora', '1 partida jugada', '340 partidas jugadas', '', '340 matches played']);
	});
});

it('cuenta una visita de YouTube que jugó, sin duplicar las partidas', async () => {
	expect(leerAviso('heliara 1 1 1 yt')).toBeNull();
	expect(leerAviso('pumzaka 1 1 0 yt')).toBeNull();
	await n.sumar(leerAviso('pumzaka 1 1 2 yt')!);
	await n.sumar(leerAviso('pumzaka 1 0 1')!);
	const r = await n.resumen();
	expect(r.youtube).toBe(1);
	expect(r.dias.find((d) => d.juego === 'pumzaka')?.partidas).toBe(3);
});
