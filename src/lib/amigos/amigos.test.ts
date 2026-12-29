import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Base, Orden } from '#lib/cuenta/cuentas.ts';
import { Amigos } from './amigos';
import { FORMA, inventar, TOPES } from './comun';
import { fea } from './filtro';
import { enlaceDe, SALAS, sirve } from './salas';
import { juegos } from '#lib/juegos.ts';

const DIA = 86_400_000;
let db: DatabaseSync, a: Amigos, t: number;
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
const lista = async (c: string) => (await a.todo(c)).todo;
const nombres = async (c: string) => (await lista(c)).amigos.map((x) => x.usuario);
async function juntar(x: string, y: string) {
	await a.pedir(x, { usuario: y });
	await a.aceptar(y, x);
}

beforeEach(async () => {
	db = new DatabaseSync(':memory:');
	t = 1e12;
	a = new Amigos(base(), () => t);
	// En las pruebas la cuenta se llama como su usuario.
	for (const u of ['luna', 'tito', 'rosa']) await a.llamarse(u, u, `${u}123@correo.com`);
});

describe('el usuario', () => {
	it('se limpia, no se repite y no puede ser el comienzo del correo', async () => {
		await a.llamarse('beto', ' @Beto_9 ', 'x@correo.com');
		expect((await lista('beto')).yo?.usuario).toBe('beto_9');
		await expect(a.llamarse('otro', 'BETO_9', 'x@correo.com')).rejects.toThrow('ya tiene dueño');
		await expect(a.llamarse('ana', 'ana_perez', 'ana.perez@correo.com')).rejects.toThrow('correo');
	});
	it('rechaza lo que no tiene la forma, lo feo y lo que se hace pasar por nosotros', async () => {
		for (const u of ['ab', '123', 'con espacio', 'ñandu', 'x'.repeat(17), null, 'p1nga', 'nini_oficial', 'admin']) await expect(a.llamarse('otro', u, 'x@c.co')).rejects.toThrow();
		for (const u of ['computadora', 'esperanza', 'per_4']) expect(fea(u), u).toBe(false);
		for (const u of ['puuuta', 'perrrra', 'p3rr4']) expect(fea(u), u).toBe(true);
	});
	it('se cambia una vez cada 30 días', async () => {
		await expect(a.llamarse('luna', 'luna2', 'x@c.co')).rejects.toThrow('30 días');
		t += 30 * DIA;
		await a.llamarse('luna', 'luna2', 'x@c.co');
		expect((await lista('luna')).yo?.usuario).toBe('luna2');
	});
	it('los inventados siempre sirven', () => {
		for (let i = 0; i < 500; i++) {
			const u = inventar();
			expect(u).toMatch(FORMA);
			expect(fea(u), u).toBe(false);
		}
	});
});

describe('hacerse amigos', () => {
	it('por usuario: hace falta que el otro acepte', async () => {
		expect(await a.pedir('luna', { usuario: '@Tito' })).toEqual({ usuario: 'tito', ya: false, suena: 'tito' });
		expect((await lista('luna')).mandadas).toEqual(['tito']);
		expect((await lista('tito')).llegan).toEqual(['luna']);
		expect(await nombres('luna')).toEqual([]);
		await a.aceptar('tito', 'luna');
		expect(await nombres('luna')).toEqual(['tito']);
		expect(await nombres('tito')).toEqual(['luna']);
		expect((await lista('luna')).mandadas).toEqual([]);
	});
	it('por enlace, y uno nuevo apaga el viejo', async () => {
		const enlace = (await lista('tito')).yo!.enlace;
		expect(await a.deEnlace(enlace)).toBe('tito');
		await a.otroEnlace('tito');
		await expect(a.pedir('luna', { enlace })).rejects.toThrow('ya no sirve');
		await a.pedir('luna', { enlace: (await lista('tito')).yo!.enlace });
		expect((await lista('tito')).llegan).toEqual(['luna']);
	});
	it('si los dos se lo piden, quedan amigos de una vez', async () => {
		await a.pedir('luna', { usuario: 'tito' });
		expect(await a.pedir('tito', { usuario: 'luna' })).toMatchObject({ ya: true, suena: 'luna' });
		expect(await nombres('luna')).toEqual(['tito']);
	});
	it('nadie se cuela: ni aceptar lo que no llegó, ni agregarse solo, ni sin usuario', async () => {
		await expect(a.aceptar('tito', 'luna')).rejects.toThrow('ya no está');
		await expect(a.pedir('luna', { usuario: 'luna' })).rejects.toThrow('eres tú');
		await expect(a.pedir('luna', { usuario: 'nadie_aqui' })).rejects.toThrow('No encontramos');
		await expect(a.pedir('sin_usuario', { usuario: 'luna' })).rejects.toThrow('escoge tu usuario');
	});
	it('un no es un no: quien pidió no se entera, y por más que insista no vuelve a sonar', async () => {
		await a.pedir('luna', { usuario: 'tito' });
		await a.rechazar('tito', 'luna');
		expect((await lista('luna')).mandadas).toEqual(['tito']);
		expect((await a.pedir('luna', { usuario: 'tito' })).suena).toBeNull();
		await a.cancelar('luna', 'tito');
		expect((await lista('luna')).mandadas).toEqual([]);
		t += 10 * DIA;
		await a.barrer();
		expect(await a.pedir('luna', { usuario: 'tito' })).toEqual({ usuario: 'tito', ya: false, suena: null });
		expect((await lista('tito')).llegan).toEqual([]);
		// Si es él quien cambia de idea, sí.
		expect((await a.pedir('tito', { usuario: 'luna' })).ya).toBe(true);
	});
	it('mandar y cancelar sin parar suena una sola vez al día', async () => {
		expect((await a.pedir('luna', { usuario: 'tito' })).suena).toBe('tito');
		for (let i = 0; i < 3; i++) {
			await a.cancelar('luna', 'tito');
			expect((await lista('tito')).llegan).toEqual([]);
			expect((await a.pedir('luna', { usuario: 'tito' })).suena).toBeNull();
		}
		expect((await lista('tito')).llegan).toEqual(['luna']);
	});
	it('tiene tope de solicitudes y de amigos', async () => {
		for (let i = 0; i <= TOPES.mandadas; i++) await a.llamarse(`p${i}`, `per_${i}`, 'x@c.co');
		for (let i = 0; i < TOPES.mandadas; i++) await a.pedir('luna', { usuario: `per_${i}` });
		await expect(a.pedir('luna', { usuario: `per_${TOPES.mandadas}` })).rejects.toThrow('esperando');
		for (let i = 0; i < TOPES.amigos; i++) db.prepare('INSERT INTO amistades (de, para, desde) VALUES (?, ?, 1)').run('tito', `z${i}`);
		await a.pedir('rosa', { usuario: 'tito' });
		await expect(a.aceptar('tito', 'rosa')).rejects.toThrow('llena');
	});
});

describe('quitar, silenciar y bloquear', () => {
	beforeEach(() => juntar('luna', 'tito'));
	it('quitar saca a los dos', async () => {
		await a.quitar('luna', 'tito');
		expect(await nombres('luna')).toEqual([]);
		expect(await nombres('tito')).toEqual([]);
	});
	it('silenciar es solo mío', async () => {
		await a.callar('luna', 'tito', true);
		expect((await lista('luna')).amigos[0].callado).toBe(true);
		expect((await lista('tito')).amigos[0].callado).toBe(false);
	});
	it('a quien bloqueo no me encuentra más, y no se entera', async () => {
		await a.bloquear('luna', 'tito');
		expect(await nombres('tito')).toEqual([]);
		expect((await lista('luna')).bloqueados).toEqual(['tito']);
		// Para él es una solicitud como cualquiera.
		expect(await a.pedir('tito', { usuario: 'luna' })).toEqual({ usuario: 'luna', ya: false, suena: null });
		expect((await lista('tito')).mandadas).toEqual(['luna']);
		expect((await lista('luna')).llegan).toEqual([]);
		await expect(a.pedir('luna', { usuario: 'tito' })).rejects.toThrow('bloqueado');
		await a.desbloquear('luna', 'tito');
		expect((await a.pedir('luna', { usuario: 'tito' })).ya).toBe(true);
	});
	it('bloquear a quien me pidió no lo deja insistir', async () => {
		await a.pedir('rosa', { usuario: 'luna' });
		await a.bloquear('luna', 'rosa');
		await a.cancelar('rosa', 'luna');
		await a.desbloquear('luna', 'rosa');
		expect((await a.pedir('rosa', { usuario: 'luna' })).suena).toBeNull();
	});
});

describe('invitar a jugar', () => {
	beforeEach(() => juntar('luna', 'tito'));
	const invitar = (de: string, a_: string, sala = 'ABCDE') => a.invitar(de, a_, 'heliara', sala);
	it('le llega al amigo, cuenta como nueva y se puede abrir', async () => {
		const i = await invitar('luna', 'tito');
		expect(i).toEqual({ a: 'tito', id: t, suena: true });
		expect((await lista('tito')).amigos[0].nuevos).toBe(1);
		expect((await lista('luna')).amigos[0].nuevos).toBe(0);
		const { filas } = await a.conversacion('tito', 'luna');
		expect(filas).toEqual([{ id: t, de: 'luna', juego: 'heliara', sala: 'ABCDE', texto: null }]);
		expect(await a.invitacion('tito', 'luna', i.id)).toMatchObject({ sala: 'ABCDE', vencida: false });
		expect(await a.ver('tito', 'luna', i.id)).toBe(true);
		expect(await a.ver('tito', 'luna', i.id)).toBe(false);
		expect((await lista('tito')).amigos[0].nuevos).toBe(0);
	});
	it('solo entre amigos: ni desconocidos, ni bloqueados, ni la de otra conversación', async () => {
		await expect(invitar('rosa', 'tito')).rejects.toThrow('ya no está en tu lista');
		const { id } = await invitar('luna', 'tito');
		await expect(a.invitacion('rosa', 'luna', id)).rejects.toThrow();
		await juntar('rosa', 'luna');
		await expect(a.invitacion('rosa', 'luna', id)).rejects.toThrow('ya no está');
		await a.bloquear('tito', 'luna');
		await expect(invitar('luna', 'tito', 'FGHJK')).rejects.toThrow('ya no está en tu lista');
		await expect(a.conversacion('luna', 'tito')).rejects.toThrow('ya no está en tu lista');
	});
	it('a quien me silenció no le suena, pero le queda', async () => {
		await a.callar('tito', 'luna', true);
		expect((await invitar('luna', 'tito')).suena).toBe(false);
		expect((await lista('tito')).amigos[0].nuevos).toBe(1);
	});
	it('no repite la misma en un minuto, y dos a la vez no se pisan', async () => {
		await invitar('luna', 'tito');
		await expect(invitar('luna', 'tito')).rejects.toThrow('Ya invitaste');
		expect((await invitar('tito', 'luna')).id).toBe(t + 1);
		t += 61_000;
		await invitar('luna', 'tito');
	});
	it('vence a las dos horas y se borra a los 14 días', async () => {
		const { id } = await invitar('luna', 'tito');
		t += 2 * 3600_000 + 1;
		expect((await a.invitacion('tito', 'luna', id)).vencida).toBe(true);
		t += 14 * DIA;
		expect((await lista('tito')).amigos[0].nuevos).toBe(0);
		expect((await a.conversacion('tito', 'luna')).filas).toEqual([]);
		await a.barrer();
		expect(db.prepare('SELECT COUNT(*) AS n FROM mensajes').get()).toEqual({ n: 0 });
	});
	it('solo acepta códigos con su forma: nunca una dirección', async () => {
		for (const x of ['abcde', 'ABCDE/', '//malo.com', 'ABCDEF', '']) await expect(a.invitar('luna', 'tito', 'heliara', x)).rejects.toThrow('no se puede compartir');
		expect(sirve('constructor', 'x')).toBe(false);
		expect(enlaceDe('pumzaka', 'ABC12')).toBe('/pumzaka/#sala=ABC12');
		for (const id of Object.keys(SALAS)) expect(juegos.some((j) => j.id === id), id).toBe(true);
	});
});

describe('chat escrito', () => {
	beforeEach(async () => {
		await juntar('luna', 'tito');
		await a.encender('luna', true);
		await a.encender('tito', true);
	});
	it('va y viene entre amigos, en orden', async () => {
		expect(await a.escribir('luna', 'tito', ' hola  ')).toEqual({ a: 'tito', yo: 'luna', otro: 'tito', id: t, texto: 'hola', callado: false });
		await a.escribir('tito', 'luna', '¿jugamos?');
		const { filas, chat } = await a.conversacion('luna', 'tito');
		expect(chat).toBe(true);
		expect(filas.map((f) => [f.de, f.texto])).toEqual([['luna', 'hola'], ['tito', '¿jugamos?']]);
		expect((await lista('luna')).amigos[0].nuevos).toBe(1);
	});
	it('hace falta que los dos lo tengan encendido', async () => {
		await a.encender('tito', false);
		await expect(a.escribir('luna', 'tito', 'hola')).rejects.toThrow('apagado');
		await expect(a.escribir('tito', 'luna', 'hola')).rejects.toThrow('Enciende primero');
		expect((await a.conversacion('luna', 'tito')).chat).toBe(false);
	});
	it('nadie más le puede escribir ni leer', async () => {
		await a.encender('rosa', true);
		await expect(a.escribir('rosa', 'luna', 'hola')).rejects.toThrow('ya no está en tu lista');
		await expect(a.conversacion('rosa', 'luna')).rejects.toThrow();
		await a.bloquear('tito', 'luna');
		await expect(a.escribir('luna', 'tito', 'hola')).rejects.toThrow('ya no está en tu lista');
	});
	it('no deja pasar lo vacío, lo larguísimo ni los datos para salirse de aquí', async () => {
		for (const x of ['', '   ', '\u200b', 'x'.repeat(301), 'escríbeme al 6123-4567', 'https://malo.com', 7]) await expect(a.escribir('luna', 'tito', x)).rejects.toThrow();
	});
	it('frena a quien escribe sin parar', async () => {
		for (let i = 0; i < 20; i++) await a.escribir('luna', 'tito', `${i}`);
		await expect(a.escribir('luna', 'tito', 'otro')).rejects.toThrow('muy rápido');
		t += 61_000;
		await a.escribir('luna', 'tito', 'ya');
	});
	it('el reporte lleva lo que se escribieron, aunque quien molestó ya se haya ido', async () => {
		await a.escribir('tito', 'luna', 'algo feo');
		await a.quitar('tito', 'luna');
		await a.reportar('luna', { usuario: 'tito', motivo: 'insulta' });
		expect((await a.reportes())[0].mensajes).toEqual([{ mio: false, texto: 'algo feo', cuando: t }]);
	});
});

describe('reportes', () => {
	it('valen para quien ya no está en la lista, y se borran solos', async () => {
		await a.reportar('luna', { usuario: 'tito', motivo: 'insulta', nota: 'x'.repeat(900) });
		const [r] = await a.reportes();
		expect(r).toMatchObject({ de: 'luna', usuario: 'tito', motivo: 'insulta', vetado: false });
		expect(r.nota).toHaveLength(500);
		t += 91 * DIA;
		await a.barrer();
		expect(await a.reportes()).toEqual([]);
	});
	it('pide un motivo de la lista y tiene tope por día', async () => {
		await expect(a.reportar('luna', { usuario: 'tito', motivo: 'porque sí' })).rejects.toThrow('Escoge');
		for (let i = 0; i < 10; i++) await a.reportar('luna', { usuario: 'tito', motivo: 'otro' });
		await expect(a.reportar('luna', { usuario: 'tito', motivo: 'otro' })).rejects.toThrow('muchos');
	});
	it('a quien se le quita la lista no puede agregar ni lo pueden agregar', async () => {
		await a.reportar('luna', { usuario: 'tito', motivo: 'sexual' });
		expect(await a.atender((await a.reportes())[0].id, true)).toBe('tito');
		expect(await a.reportes()).toEqual([]);
		await expect(a.pedir('tito', { usuario: 'rosa' })).rejects.toThrow('en pausa');
		await expect(a.pedir('rosa', { usuario: 'tito' })).rejects.toThrow('No encontramos');
	});
});

describe('quién está', () => {
	it('dice en qué juego anda y a quién hay que avisarle', async () => {
		await juntar('luna', 'tito');
		await juntar('luna', 'rosa');
		expect(await a.anotar('tito', '')).toEqual([]);
		expect(await a.anotar('luna', 'heliara')).toEqual(['tito']);
		const { todo, hay } = await a.todo('tito');
		expect(todo.amigos[0]).toMatchObject({ usuario: 'luna', conectado: true, juego: 'heliara' });
		expect(hay.get('luna')).toBe('luna');
		await a.anotar('luna', null);
		expect((await lista('tito')).amigos[0]).toMatchObject({ conectado: false, juego: null });
	});
});

it('nada de lo que sale lleva el correo ni el número de la cuenta', async () => {
	await a.llamarse('CUENTA-A', 'ana_x', 'secreto@correo.com');
	await a.llamarse('CUENTA-B', 'beto_x', 'secreto@correo.com');
	await juntar2();
	const todo = JSON.stringify([await lista('CUENTA-A'), await lista('CUENTA-B')]);
	expect(todo).not.toMatch(/CUENTA|secreto/);
	async function juntar2() {
		await a.pedir('CUENTA-A', { usuario: 'beto_x' });
		await a.aceptar('CUENTA-B', 'ana_x');
	}
});
it('al borrar la cuenta no queda nada suyo', async () => {
	await juntar('luna', 'tito');
	await a.pedir('luna', { usuario: 'rosa' });
	await a.bloquear('rosa', 'luna');
	await a.invitar('tito', 'luna', 'heliara', 'ABCDE');
	await a.anotar('luna', '');
	await a.borrar('luna');
	expect(db.prepare('SELECT * FROM mensajes').all()).toEqual([]);
	for (const x of ['usuarios', 'presencia']) expect(db.prepare(`SELECT * FROM ${x} WHERE cuenta = 'luna'`).all()).toEqual([]);
	for (const x of ['amistades', 'solicitudes', 'bloqueos']) expect(db.prepare(`SELECT * FROM ${x} WHERE de = 'luna' OR para = 'luna'`).all()).toEqual([]);
});
