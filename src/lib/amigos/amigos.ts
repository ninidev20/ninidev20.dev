// La lista de amigos: quién es amigo de quién, quién lo pidió, a quién se bloqueó y qué se reportó. Vive en
// la base de las cuentas para borrarse con ellas. Hacia afuera una persona es solo su usuario. Lo que se
// guarda está dicho en /privacidad: si cambia aquí, cambia allá.
import { Malo, type Base } from '#lib/cuenta/cuentas.ts';
import { DIAS_MENSAJES, DIAS_REPORTE, DIAS_USUARIO, FORMA, limpio, MOTIVOS, TOPES, VENCE_INVITACION, type Todo, type Yo } from './comun.ts';
import { deLaCasa, fea } from './filtro.ts';
import { sirve } from './salas.ts';
import { LARGO, limpiar, prohibido } from './texto.ts';

const DIA = 86_400_000;

const TABLAS = [
	`CREATE TABLE IF NOT EXISTS usuarios (cuenta TEXT PRIMARY KEY, usuario TEXT NOT NULL UNIQUE, enlace TEXT NOT NULL UNIQUE, oculto INTEGER NOT NULL DEFAULT 0, cambiado INTEGER NOT NULL, vetado INTEGER NOT NULL DEFAULT 0) WITHOUT ROWID`,
	// Cada amistad son dos filas, una por lado: así cada quien lee la suya y guarda sus propios ajustes.
	`CREATE TABLE IF NOT EXISTS amistades (de TEXT NOT NULL, para TEXT NOT NULL, desde INTEGER NOT NULL, callado INTEGER NOT NULL DEFAULT 0, visto INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (de, para)) WITHOUT ROWID`,
	// p: pendiente. c: quien la mandó se arrepintió. r: la rechazaron, y quien la mandó la sigue viendo como
	// pendiente. x: la rechazaron y después se arrepintió. Rechazada no vuelve a sonar, por más que insista.
	`CREATE TABLE IF NOT EXISTS solicitudes (de TEXT NOT NULL, para TEXT NOT NULL, estado TEXT NOT NULL, cuando INTEGER NOT NULL, PRIMARY KEY (de, para)) WITHOUT ROWID`,
	`CREATE INDEX IF NOT EXISTS solicitudes_para ON solicitudes(para)`,
	`CREATE TABLE IF NOT EXISTS bloqueos (de TEXT NOT NULL, para TEXT NOT NULL, PRIMARY KEY (de, para)) WITHOUT ROWID`,
	`CREATE INDEX IF NOT EXISTS bloqueos_para ON bloqueos(para)`,
	// Quién está conectado. Lo escribe el timbre de cada cuenta; una fila que sobró la corrige él mismo.
	`CREATE TABLE IF NOT EXISTS presencia (cuenta TEXT PRIMARY KEY, juego TEXT NOT NULL) WITHOUT ROWID`,
	// `par` son las dos cuentas en orden; `id`, la hora en milisegundos, sin repetirse en esa pareja. `texto` es
	// para el chat escrito.
	`CREATE TABLE IF NOT EXISTS mensajes (par TEXT NOT NULL, id INTEGER NOT NULL, de TEXT NOT NULL, juego TEXT, sala TEXT, texto TEXT, PRIMARY KEY (par, id)) WITHOUT ROWID`,
	// Quién encendió el chat escrito. De su edad no se guarda nada.
	`CREATE TABLE IF NOT EXISTS chats (cuenta TEXT PRIMARY KEY, desde INTEGER NOT NULL) WITHOUT ROWID`,
	`CREATE TABLE IF NOT EXISTS reportes (id INTEGER PRIMARY KEY, de TEXT NOT NULL, para TEXT NOT NULL, usuario TEXT NOT NULL, motivo TEXT NOT NULL, nota TEXT NOT NULL, mensajes TEXT NOT NULL, cuando INTEGER NOT NULL, atendido INTEGER NOT NULL DEFAULT 0)`
];

export interface Reporte {
	id: number;
	/** Quién reporta. */
	de: string;
	/** El usuario que tenía la persona reportada ese día. */
	usuario: string;
	motivo: string;
	nota: string;
	mensajes: { mio: boolean; texto: string; cuando: number }[];
	cuando: number;
	vetado: boolean;
}
interface Persona {
	cuenta: string;
	usuario: string;
	enlace: string;
	oculto: number;
	vetado: number;
}

interface Fila {
	id: number;
	de: string;
	juego: string | null;
	sala: string | null;
	texto: string | null;
}
/** Mensajes que alguien le puede mandar a una misma persona en un minuto. */
const POR_MINUTO = 20;
const parDe = (a: string, b: string) => (a < b ? `${a}:${b}` : `${b}:${a}`);
/** Igual, para usarlo dentro de una consulta. */
const PAR = "CASE WHEN a.de < a.para THEN a.de || ':' || a.para ELSE a.para || ':' || a.de END";

const azar = (n: number) => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(n)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
/** Lo mismo si no existe que si te bloqueó: no se dice a quién le caes mal. */
const NADIE = 'No encontramos a nadie con ese usuario. Revisa cómo se escribe.';

export class Amigos {
	private listas?: Promise<unknown>;
	constructor(
		private db: Base,
		private ahora: () => number = Date.now
	) {}

	private async q(sql: string, ...v: unknown[]) {
		await (this.listas ??= this.db.batch(TABLAS.map((t) => this.db.prepare(t))).catch((e) => {
			this.listas = undefined;
			throw e;
		}));
		return this.db.prepare(sql).bind(...v);
	}
	private async correr(sql: string, ...v: unknown[]) {
		return (await (await this.q(sql, ...v)).run()).meta.changes ?? 0;
	}
	private async uno<T>(sql: string, ...v: unknown[]) {
		return (await this.q(sql, ...v)).first<T>();
	}
	private async lista<T>(sql: string, ...v: unknown[]) {
		return (await (await this.q(sql, ...v)).all<T>()).results;
	}

	// ── Quién es quién ──
	persona(cuenta: string) {
		return this.uno<Persona>('SELECT * FROM usuarios WHERE cuenta = ?', cuenta);
	}
	/** Quien ya escogió usuario y puede usar la lista. */
	async yo(cuenta: string) {
		const p = await this.persona(cuenta);
		if (!p) throw new Malo(409, 'Primero escoge tu usuario.');
		if (p.vetado) throw new Malo(403, 'Tu lista de amigos está en pausa por un reporte. Si crees que es un error, escríbenos.');
		return p;
	}
	private async buscar(usuario: unknown) {
		const u = limpio(usuario);
		const p = FORMA.test(u) ? await this.uno<Persona>('SELECT * FROM usuarios WHERE usuario = ?', u) : null;
		if (!p) throw new Malo(404, NADIE);
		return p;
	}
	/** Escoge el usuario, o lo cambia. `correo` es para no dejar que ponga el suyo sin darse cuenta. */
	async llamarse(cuenta: string, x: unknown, correo: string) {
		const u = limpio(x), t = this.ahora();
		if (!FORMA.test(u)) throw new Malo(400, 'De 3 a 16 letras sin tilde, números o guion bajo.');
		if (u === correo.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 16)) throw new Malo(400, 'Ese es el comienzo de tu correo. Escoge otro, para que nadie lo adivine.');
		if (fea(u) || deLaCasa(u)) throw new Malo(400, 'Ese usuario no se puede. Prueba con otro.');
		const antes = await this.persona(cuenta);
		if (antes?.usuario === u) return;
		if (antes) {
			const { cambiado } = (await this.uno<{ cambiado: number }>('SELECT cambiado FROM usuarios WHERE cuenta = ?', cuenta))!;
			const falta = Math.ceil((cambiado + DIAS_USUARIO * DIA - t) / DIA);
			if (falta > 0) throw new Malo(429, `Podrás cambiarlo en ${falta} ${falta === 1 ? 'día' : 'días'}.`);
		}
		const n = antes
			? await this.correr('UPDATE OR IGNORE usuarios SET usuario = ?, cambiado = ? WHERE cuenta = ?', u, t, cuenta)
			: await this.correr('INSERT OR IGNORE INTO usuarios (cuenta, usuario, enlace, cambiado) VALUES (?, ?, ?, ?)', cuenta, u, azar(12), t);
		if (!n) throw new Malo(409, 'Ese usuario ya tiene dueño. Prueba con otro.');
	}
	/** Un enlace nuevo; el de antes deja de servir. */
	async otroEnlace(cuenta: string) {
		await this.correr('UPDATE usuarios SET enlace = ? WHERE cuenta = ?', azar(12), cuenta);
	}
	async ocultarse(cuenta: string, si: boolean) {
		await this.correr('UPDATE usuarios SET oculto = ? WHERE cuenta = ?', +si, cuenta);
	}
	/** De quién es este enlace. */
	async deEnlace(x: unknown) {
		const p = typeof x === 'string' && /^[\w-]{16}$/.test(x) ? await this.uno<{ usuario: string }>('SELECT usuario FROM usuarios WHERE enlace = ? AND vetado = 0', x) : null;
		if (!p) throw new Malo(404, 'Ese enlace ya no sirve. Pídele a tu amigo el nuevo.');
		return p.usuario;
	}

	// ── La lista ──
	/** Todo lo de una persona. `hay` dice quién parece conectado: la cuenta, para preguntarle a su timbre. */
	async todo(cuenta: string): Promise<{ todo: Todo; hay: Map<string, string> }> {
		const p = await this.persona(cuenta);
		if (!p) return { todo: { yo: null, amigos: [], llegan: [], mandadas: [], bloqueados: [] }, hay: new Map() };
		const usuarios = (l: { usuario: string }[]) => l.map((x) => x.usuario);
		const [amigos, llegan, mandadas, bloqueados, chat] = await Promise.all([
			this.lista<{ usuario: string; para: string; callado: number; juego: string | null; nuevos: number }>(
				`SELECT u.usuario, a.para, a.callado, p.juego,
					(SELECT COUNT(*) FROM mensajes m WHERE m.par = ${PAR} AND m.id > MAX(a.visto, ?2) AND m.de = a.para) AS nuevos
				FROM amistades a JOIN usuarios u ON u.cuenta = a.para LEFT JOIN presencia p ON p.cuenta = a.para WHERE a.de = ?1 ORDER BY u.usuario`,
				cuenta,
				this.ahora() - DIAS_MENSAJES * DIA
			),
			this.lista<{ usuario: string }>("SELECT u.usuario FROM solicitudes s JOIN usuarios u ON u.cuenta = s.de WHERE s.para = ?1 AND s.estado = 'p' AND u.vetado = 0 AND s.de NOT IN (SELECT para FROM bloqueos WHERE de = ?1) ORDER BY s.cuando DESC LIMIT ?2", cuenta, TOPES.llegan),
			this.lista<{ usuario: string }>("SELECT u.usuario FROM solicitudes s JOIN usuarios u ON u.cuenta = s.para WHERE s.de = ? AND s.estado IN ('p', 'r') ORDER BY s.cuando DESC", cuenta),
			this.lista<{ usuario: string }>('SELECT u.usuario FROM bloqueos b JOIN usuarios u ON u.cuenta = b.para WHERE b.de = ? ORDER BY u.usuario', cuenta),
			this.uno('SELECT 1 FROM chats WHERE cuenta = ?', cuenta)
		]);
		const yo: Yo = { usuario: p.usuario, enlace: p.enlace, oculto: !!p.oculto, partida: null, chat: !!chat };
		return {
			todo: {
				yo,
				amigos: amigos.map((a) => ({ usuario: a.usuario, conectado: a.juego !== null, juego: a.juego || null, callado: !!a.callado, nuevos: a.nuevos })),
				llegan: usuarios(llegan),
				mandadas: usuarios(mandadas),
				bloqueados: usuarios(bloqueados)
			},
			hay: new Map(amigos.filter((a) => a.juego !== null).map((a) => [a.usuario, a.para]))
		};
	}
	/** La cuenta de un amigo. Si ya no lo es, no se dice por qué. */
	async amigo(cuenta: string, usuario: unknown) {
		const p = await this.uno<{ cuenta: string; usuario: string; callado: number }>('SELECT u.cuenta, u.usuario, a.callado FROM amistades a JOIN usuarios u ON u.cuenta = a.para WHERE a.de = ? AND u.usuario = ?', cuenta, limpio(usuario));
		if (!p) throw new Malo(404, 'Esa persona ya no está en tu lista.');
		return p;
	}
	private async caben(cuenta: string) {
		return ((await this.uno<{ n: number }>('SELECT COUNT(*) AS n FROM amistades WHERE de = ?', cuenta))?.n ?? 0) < TOPES.amigos;
	}
	private async juntar(a: string, b: string) {
		if (!(await this.caben(a))) throw new Malo(409, `Tu lista está llena: caben ${TOPES.amigos} amigos.`);
		if (!(await this.caben(b))) throw new Malo(409, 'Su lista de amigos está llena.');
		const t = this.ahora(), fila = 'INSERT OR IGNORE INTO amistades (de, para, desde) VALUES (?, ?, ?)', fuera = 'DELETE FROM solicitudes WHERE de = ? AND para = ?';
		await this.db.batch([await this.q(fila, a, b, t), await this.q(fila, b, a, t), await this.q(fuera, a, b), await this.q(fuera, b, a)]);
	}

	/**
	 * Pide ser amigo de alguien, por su usuario o por su enlace. `suena`: a quién hay que avisarle, si toca.
	 */
	async pedir(cuenta: string, por: { usuario?: unknown; enlace?: unknown }): Promise<{ usuario: string; ya: boolean; suena: string | null }> {
		await this.yo(cuenta);
		const t = this.ahora();
		const otro = await this.buscar(por.enlace === undefined ? por.usuario : await this.deEnlace(por.enlace));
		if (otro.cuenta === cuenta) throw new Malo(400, 'Ese eres tú.');
		if (otro.vetado) throw new Malo(404, NADIE);
		const e = (await this.uno<{ amigos: number; bloqueo: number; bloqueado: number; mia: string | null; hace: number | null; suya: string | null }>(
			`SELECT EXISTS (SELECT 1 FROM amistades WHERE de = ?1 AND para = ?2) AS amigos,
				EXISTS (SELECT 1 FROM bloqueos WHERE de = ?1 AND para = ?2) AS bloqueo,
				EXISTS (SELECT 1 FROM bloqueos WHERE de = ?2 AND para = ?1) AS bloqueado,
				(SELECT estado FROM solicitudes WHERE de = ?1 AND para = ?2) AS mia,
				(SELECT cuando FROM solicitudes WHERE de = ?1 AND para = ?2) AS hace,
				(SELECT estado FROM solicitudes WHERE de = ?2 AND para = ?1) AS suya`,
			cuenta, otro.cuenta
		))!;
		if (e.amigos) throw new Malo(409, `@${otro.usuario} ya está en tu lista.`);
		if (e.bloqueo) throw new Malo(409, `Tienes bloqueado a @${otro.usuario}. Quítale el bloqueo primero.`);
		// Los dos quieren: no hace falta otro paso. Vale también si antes le había dicho que no.
		if (!e.bloqueado && (e.suya === 'p' || e.suya === 'r')) {
			await this.juntar(cuenta, otro.cuenta);
			return { usuario: otro.usuario, ya: true, suena: otro.cuenta };
		}
		if (e.mia === 'p' || e.mia === 'r') return { usuario: otro.usuario, ya: false, suena: null };
		if (((await this.uno<{ n: number }>("SELECT COUNT(*) AS n FROM solicitudes WHERE de = ? AND estado IN ('p', 'r')", cuenta))?.n ?? 0) >= TOPES.mandadas) throw new Malo(429, `Tienes ${TOPES.mandadas} solicitudes esperando. Cancela alguna o espera a que contesten.`);
		if (e.mia) await this.correr("UPDATE solicitudes SET estado = CASE estado WHEN 'x' THEN 'r' ELSE 'p' END, cuando = ? WHERE de = ? AND para = ?", t, cuenta, otro.cuenta);
		else await this.correr("INSERT OR IGNORE INTO solicitudes (de, para, estado, cuando) VALUES (?, ?, 'p', ?)", cuenta, otro.cuenta, t);
		// Mandar y cancelar sin parar no hace sonar dos veces el mismo día. Tampoco a quien ya dijo que no.
		const suena = !e.bloqueado && e.mia !== 'x' && !(e.mia === 'c' && (e.hace ?? 0) > t - DIA);
		return { usuario: otro.usuario, ya: false, suena: suena ? otro.cuenta : null };
	}
	/** Dice que sí a una solicitud. Devuelve la cuenta de su nuevo amigo. */
	async aceptar(cuenta: string, usuario: unknown) {
		await this.yo(cuenta);
		const otro = await this.buscar(usuario);
		if (!(await this.uno("SELECT 1 FROM solicitudes WHERE de = ? AND para = ? AND estado = 'p'", otro.cuenta, cuenta))) throw new Malo(404, 'Esa solicitud ya no está.');
		await this.juntar(cuenta, otro.cuenta);
		return otro.cuenta;
	}
	/** Dice que no. Quien la mandó no se entera. */
	async rechazar(cuenta: string, usuario: unknown) {
		const otro = await this.buscar(usuario);
		await this.correr("UPDATE solicitudes SET estado = 'r' WHERE de = ? AND para = ? AND estado = 'p'", otro.cuenta, cuenta);
	}
	/** Se arrepiente de una que mandó. */
	async cancelar(cuenta: string, usuario: unknown) {
		const otro = await this.buscar(usuario);
		await this.correr("UPDATE solicitudes SET estado = CASE estado WHEN 'r' THEN 'x' ELSE 'c' END WHERE de = ? AND para = ? AND estado IN ('p', 'r')", cuenta, otro.cuenta);
		return otro.cuenta;
	}
	/** Devuelve la cuenta de quien salió, para que su lista se actualice. */
	async quitar(cuenta: string, usuario: unknown) {
		const otro = await this.buscar(usuario), fuera = 'DELETE FROM amistades WHERE de = ? AND para = ?';
		await this.db.batch([await this.q(fuera, cuenta, otro.cuenta), await this.q(fuera, otro.cuenta, cuenta)]);
		return otro.cuenta;
	}
	async callar(cuenta: string, usuario: unknown, si: boolean) {
		await this.correr('UPDATE amistades SET callado = ? WHERE de = ? AND para = ?', +si, cuenta, (await this.amigo(cuenta, usuario)).cuenta);
	}
	/** Fuera de la lista, y sus solicitudes no vuelven a llegar. No se le avisa. */
	async bloquear(cuenta: string, usuario: unknown) {
		const otro = await this.buscar(usuario);
		if (otro.cuenta === cuenta) throw new Malo(400, 'Ese eres tú.');
		await this.db.batch([
			await this.q('INSERT OR IGNORE INTO bloqueos (de, para) VALUES (?, ?)', cuenta, otro.cuenta),
			await this.q('DELETE FROM amistades WHERE (de = ?1 AND para = ?2) OR (de = ?2 AND para = ?1)', cuenta, otro.cuenta),
			await this.q('DELETE FROM solicitudes WHERE de = ? AND para = ?', cuenta, otro.cuenta),
			await this.q("UPDATE solicitudes SET estado = CASE estado WHEN 'c' THEN 'x' WHEN 'p' THEN 'r' ELSE estado END WHERE de = ? AND para = ?", otro.cuenta, cuenta)
		]);
		return otro.cuenta;
	}
	async desbloquear(cuenta: string, usuario: unknown) {
		await this.correr('DELETE FROM bloqueos WHERE de = ? AND para = ?', cuenta, (await this.buscar(usuario)).cuenta);
	}

	// ── Invitar a jugar ──
	/**
	 * Le manda a un amigo la entrada a una partida. `suena`: si hay que avisarle; quien lo silenció la ve
	 * cuando abre la lista.
	 */
	async invitar(cuenta: string, usuario: unknown, juego: string, sala: string) {
		await this.yo(cuenta);
		if (!sirve(juego, sala)) throw new Malo(400, 'Esa partida no se puede compartir.');
		const otro = await this.amigo(cuenta, usuario), par = parDe(cuenta, otro.cuenta), t = this.ahora();
		const e = (await this.uno<{ ultimo: number | null; misma: number | null; callado: number }>(
			`SELECT (SELECT MAX(id) FROM mensajes WHERE par = ?1) AS ultimo,
				(SELECT MAX(id) FROM mensajes WHERE par = ?1 AND id > ?2 AND de = ?3 AND sala = ?4) AS misma,
				(SELECT callado FROM amistades WHERE de = ?5 AND para = ?3) AS callado`,
			par, t - 60_000, cuenta, sala, otro.cuenta
		))!;
		if (e.misma) throw new Malo(429, `Ya invitaste a @${otro.usuario}. Dale un minuto.`);
		const id = Math.max(t, (e.ultimo ?? 0) + 1);
		await this.correr('INSERT INTO mensajes (par, id, de, juego, sala) VALUES (?, ?, ?, ?, ?)', par, id, cuenta, juego, sala);
		return { a: otro.cuenta, id, suena: !e.callado };
	}
	// ── Chat escrito ──
	async encender(cuenta: string, si: boolean) {
		await this.yo(cuenta);
		if (si) await this.correr('INSERT OR IGNORE INTO chats (cuenta, desde) VALUES (?, ?)', cuenta, this.ahora());
		else await this.correr('DELETE FROM chats WHERE cuenta = ?', cuenta);
	}
	/** Le escribe a un amigo. Los dos tienen que haber encendido el chat. */
	async escribir(cuenta: string, usuario: unknown, x: unknown) {
		const yo = await this.yo(cuenta), texto = limpiar(x);
		if (!texto) throw new Malo(400, 'Escribe algo primero.');
		if (texto.length > LARGO) throw new Malo(400, `Es muy largo: caben ${LARGO} letras.`);
		const no = prohibido(texto);
		if (no) throw new Malo(400, no);
		const otro = await this.amigo(cuenta, usuario), par = parDe(cuenta, otro.cuenta), t = this.ahora();
		const e = (await this.uno<{ ultimo: number | null; seguidos: number; callado: number; mio: number; suyo: number }>(
			`SELECT (SELECT MAX(id) FROM mensajes WHERE par = ?1) AS ultimo,
				(SELECT COUNT(*) FROM mensajes WHERE par = ?1 AND id > ?2 AND de = ?3) AS seguidos,
				(SELECT callado FROM amistades WHERE de = ?4 AND para = ?3) AS callado,
				EXISTS (SELECT 1 FROM chats WHERE cuenta = ?3) AS mio,
				EXISTS (SELECT 1 FROM chats WHERE cuenta = ?4) AS suyo`,
			par, t - 60_000, cuenta, otro.cuenta
		))!;
		if (!e.mio) throw new Malo(403, 'Enciende primero el chat escrito.');
		if (!e.suyo) throw new Malo(403, `@${otro.usuario} tiene apagado el chat escrito. Puedes invitar a jugar.`);
		if (e.seguidos >= POR_MINUTO) throw new Malo(429, 'Vas muy rápido. Espera un momento.');
		const id = Math.max(t, (e.ultimo ?? 0) + 1);
		await this.correr('INSERT INTO mensajes (par, id, de, texto) VALUES (?, ?, ?, ?)', par, id, cuenta, texto);
		return { a: otro.cuenta, yo: yo.usuario, otro: otro.usuario, id, texto, callado: !!e.callado };
	}

	/** Lo último que se mandaron, del más viejo al más nuevo. */
	async conversacion(cuenta: string, usuario: unknown) {
		const otro = await this.amigo(cuenta, usuario);
		const [l, c] = await Promise.all([
			this.lista<Fila>('SELECT id, de, juego, sala, texto FROM mensajes WHERE par = ? AND id > ? ORDER BY id DESC LIMIT 60', parDe(cuenta, otro.cuenta), this.ahora() - DIAS_MENSAJES * DIA),
			this.uno<{ n: number }>('SELECT COUNT(*) AS n FROM chats WHERE cuenta IN (?, ?)', cuenta, otro.cuenta)
		]);
		return { filas: l.reverse(), chat: c?.n === 2 };
	}
	/** Ya vio hasta aquí. Devuelve si hacía falta anotarlo. */
	async ver(cuenta: string, usuario: unknown, id: unknown) {
		if (!Number.isSafeInteger(id)) throw new Malo(400, 'No se entiende.');
		return !!(await this.correr('UPDATE amistades SET visto = ?1 WHERE de = ?2 AND para = (SELECT cuenta FROM usuarios WHERE usuario = ?3) AND visto < ?1', id, cuenta, limpio(usuario)));
	}
	/** Una invitación que está en su conversación con ese amigo, para entrar por ella. */
	async invitacion(cuenta: string, usuario: unknown, id: unknown) {
		const otro = await this.amigo(cuenta, usuario);
		const f = await this.uno<Fila>('SELECT id, de, juego, sala, texto FROM mensajes WHERE par = ? AND id = ?', parDe(cuenta, otro.cuenta), Number(id));
		if (!f || !sirve(f.juego, f.sala)) throw new Malo(404, 'Esa invitación ya no está.');
		return { ...f, juego: f.juego!, sala: f.sala!, vencida: this.vencida(f.id) };
	}
	vencida = (id: number) => id < this.ahora() - VENCE_INVITACION;

	// ── Reportes ──
	/** Vale para cualquiera, esté o no en la lista: quien molesta se puede salir antes de que lo reporten. */
	async reportar(cuenta: string, p: { usuario?: unknown; motivo?: unknown; nota?: unknown }) {
		const t = this.ahora(), otro = await this.buscar(p.usuario);
		if (otro.cuenta === cuenta) throw new Malo(400, 'Ese eres tú.');
		if (typeof p.motivo !== 'string' || !(p.motivo in MOTIVOS)) throw new Malo(400, 'Escoge qué pasó.');
		if (((await this.uno<{ n: number }>('SELECT COUNT(*) AS n FROM reportes WHERE de = ? AND cuando > ?', cuenta, t - DIA))?.n ?? 0) >= 10) throw new Malo(429, 'Hoy ya mandaste muchos reportes. Los vamos a leer. Mientras tanto, puedes bloquear.');
		// Con el reporte va lo último que se escribieron: sin eso no hay cómo saber qué pasó.
		const l = await this.lista<Fila>('SELECT id, de, juego, sala, texto FROM mensajes WHERE par = ? ORDER BY id DESC LIMIT 40', parDe(cuenta, otro.cuenta));
		const mensajes = l.reverse().map((m) => ({ mio: m.de === cuenta, texto: m.texto ?? `(Invitación a jugar ${m.juego})`, cuando: m.id }));
		const nota = typeof p.nota === 'string' ? p.nota.trim().slice(0, 500) : '';
		await this.correr('INSERT INTO reportes (de, para, usuario, motivo, nota, mensajes, cuando) VALUES (?, ?, ?, ?, ?, ?, ?)', cuenta, otro.cuenta, otro.usuario, p.motivo, nota, JSON.stringify(mensajes), t);
	}
	/** Los que faltan por atender, para quien lleva NiniDev20. */
	async reportes(): Promise<Reporte[]> {
		const l = await this.lista<Omit<Reporte, 'mensajes' | 'vetado'> & { mensajes: string; vetado: number | null }>(
			"SELECT r.id, COALESCE(d.usuario, 'cuenta borrada') AS de, r.usuario, r.motivo, r.nota, r.mensajes, r.cuando, p.vetado FROM reportes r LEFT JOIN usuarios d ON d.cuenta = r.de LEFT JOIN usuarios p ON p.cuenta = r.para WHERE r.atendido = 0 ORDER BY r.cuando DESC LIMIT 100"
		);
		return l.map((r) => ({ ...r, mensajes: JSON.parse(r.mensajes) as Reporte['mensajes'], vetado: !!r.vetado }));
	}
	/** Cierra un reporte. Con `vetar`, la persona reportada deja de poder usar la lista. Devuelve su cuenta. */
	async atender(id: unknown, vetar: unknown) {
		const r = await this.uno<{ para: string }>('UPDATE reportes SET atendido = 1 WHERE id = ? RETURNING para', Number(id));
		if (!r) throw new Malo(404, 'Ese reporte ya no está.');
		if (vetar === true) await this.correr('UPDATE usuarios SET vetado = 1 WHERE cuenta = ?', r.para);
		return vetar === true ? r.para : null;
	}

	// ── Para el timbre ──
	/** Anota si está conectado y en qué juego. Devuelve los amigos conectados a los que les toca saberlo. */
	async anotar(cuenta: string, juego: string | null) {
		if (juego === null) await this.correr('DELETE FROM presencia WHERE cuenta = ?', cuenta);
		else await this.correr('INSERT INTO presencia (cuenta, juego) VALUES (?1, ?2) ON CONFLICT (cuenta) DO UPDATE SET juego = ?2', cuenta, juego);
		return this.conectados(cuenta);
	}
	/** Sus amigos que están conectados. */
	async conectados(cuenta: string) {
		return (await this.lista<{ para: string }>('SELECT a.para FROM amistades a JOIN presencia p ON p.cuenta = a.para WHERE a.de = ?', cuenta)).map((x) => x.para);
	}

	// ── Limpieza ──
	async borrar(cuenta: string) {
		await this.db.batch([
			await this.q('DELETE FROM amistades WHERE de = ?1 OR para = ?1', cuenta),
			await this.q('DELETE FROM solicitudes WHERE de = ?1 OR para = ?1', cuenta),
			await this.q('DELETE FROM bloqueos WHERE de = ?1 OR para = ?1', cuenta),
			await this.q('DELETE FROM mensajes WHERE de = ?1 OR instr(par, ?1)', cuenta),
			await this.q('DELETE FROM chats WHERE cuenta = ?', cuenta),
			await this.q('DELETE FROM presencia WHERE cuenta = ?', cuenta),
			await this.q('DELETE FROM usuarios WHERE cuenta = ?', cuenta)
		]);
	}
	/** Una vez al día. */
	async barrer() {
		const t = this.ahora();
		await this.db.batch([
			await this.q('DELETE FROM mensajes WHERE id < ?', t - DIAS_MENSAJES * DIA),
			await this.q('DELETE FROM reportes WHERE cuando < ?', t - DIAS_REPORTE * DIA),
			await this.q("DELETE FROM solicitudes WHERE estado = 'c' AND cuando < ?", t - 2 * DIA)
		]);
	}
}

let casa: Amigos | undefined;
export const amigos = (db: Base) => (casa ??= new Amigos(db));
