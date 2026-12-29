// El timbre: un Durable Object por cuenta. Guarda abiertas las conexiones de esa persona (sus pestañas y sus
// juegos) y les avisa al momento cuando un amigo se conecta o le pide algo. Duerme entre avisos, así que
// estar conectado no gasta. Lo que dura está en la base (amigos.ts); aquí solo está quién escucha ahora.
import { DurableObject } from 'cloudflare:workers';
import { Cuentas } from '#lib/cuenta/cuentas.ts';
import { juegos } from '#lib/juegos.ts';
import { amigos } from './amigos.ts';
import type { Aviso } from './comun.ts';
import { avisar, timbre } from './llamar.ts';

/** Lo que espera antes de decir que se fue: pasar de una página a otra corta y vuelve a conectar. */
const RESPIRO = 20_000;
const PESTANAS = 8;
/** Una pestaña que manda más que esto en un minuto no es alguien jugando. */
const POR_MINUTO = 40;

/** Lo que se sabe de cada pestaña conectada. */
interface Puesto {
	cuenta: string;
	/** La huella de su sesión, para cortarla si esa sesión se cierra. */
	sesion: string;
	juego: string;
	cuando: number;
}

export class Timbre extends DurableObject<Cloudflare.Env> {
	private mandados = new WeakMap<WebSocket, { desde: number; n: number }>();

	constructor(ctx: DurableObjectState, env: Cloudflare.Env) {
		super(ctx, env);
		// El latido de la conexión se contesta solo, sin despertar a nadie.
		ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('.', '.'));
	}

	override async fetch(r: Request) {
		const [suyo, mio] = Object.values(new WebSocketPair());
		const viejas = this.ctx.getWebSockets();
		if (viejas.length >= PESTANAS) viejas[0].close(4001, 'Hay muchas pestañas abiertas');
		this.ctx.acceptWebSocket(mio);
		const puesto: Puesto = { cuenta: r.headers.get('x-cuenta')!, sesion: r.headers.get('x-sesion')!, juego: '', cuando: Date.now() };
		mio.serializeAttachment(puesto);
		this.ctx.storage.kv.put('cuenta', puesto.cuenta);
		this.ctx.waitUntil(this.contar());
		return new Response(null, { status: 101, webSocket: suyo });
	}
	/** Una pestaña dice qué juego tiene abierto. Es lo único que se le escucha. */
	override async webSocketMessage(ws: WebSocket, m: string | ArrayBuffer) {
		const t = Date.now(), v = this.mandados.get(ws);
		if (!v || t - v.desde > 60_000) this.mandados.set(ws, { desde: t, n: 1 });
		else if (++v.n > POR_MINUTO) return ws.close(4002, 'Muy rápido');
		if (typeof m !== 'string' || m.length > 200) return;
		let x: { juego?: unknown };
		try {
			x = (JSON.parse(m) ?? {}) as typeof x;
		} catch {
			return;
		}
		const juego = juegos.some((j) => j.id === x.juego) ? (x.juego as string) : '';
		ws.serializeAttachment({ ...(ws.deserializeAttachment() as Puesto), juego, cuando: t });
		await this.contar();
	}
	override async webSocketClose(ws: WebSocket) {
		await this.seFue(ws);
	}
	override async webSocketError(ws: WebSocket) {
		await this.seFue(ws);
	}
	private async seFue(ws: WebSocket) {
		if (this.puestos(ws).length) await this.contar(ws);
		else await this.ctx.storage.setAlarm(Date.now() + RESPIRO);
	}
	override async alarm() {
		await this.contar();
	}

	private puestos(menos?: WebSocket) {
		return this.ctx.getWebSockets().filter((w) => w !== menos && w.readyState === WebSocket.OPEN).map((w) => w.deserializeAttachment() as Puesto);
	}
	/** `null`: no está. Si tiene varias pestañas, vale el juego que abrió de último. */
	private ahora(menos?: WebSocket) {
		if (this.ctx.storage.kv.get('oculto')) return null;
		const l = this.puestos(menos).sort((a, b) => b.cuando - a.cuando);
		return l.length ? (l.find((p) => p.juego)?.juego ?? '') : null;
	}
	/** Si cambió lo que ven los amigos, lo anota y se lo dice a los que están conectados. */
	private async contar(menos?: WebSocket) {
		const kv = this.ctx.storage.kv, cuenta = kv.get<string>('cuenta'), ahora = this.ahora(menos);
		if (!cuenta || ahora === (kv.get<string>('dicho') ?? null)) return;
		if (ahora === null) kv.delete('dicho');
		else kv.put('dicho', ahora);
		const casa = amigos(this.env.CUENTAS), yo = await casa.persona(cuenta);
		if (!yo) return;
		await avisar(this.env, await casa.anotar(cuenta, ahora), { que: 'estado', usuario: yo.usuario, conectado: ahora !== null, juego: ahora || null });
	}

	// ── Lo que le piden la página y los demás timbres ──
	/** Suena en todas sus pestañas. */
	suena(a: Aviso) {
		const texto = JSON.stringify(a);
		for (const w of this.ctx.getWebSockets()) {
			try {
				w.send(texto);
			} catch {
				// Se está cerrando.
			}
		}
	}
	/** Cómo está de verdad. La base puede haberse quedado con una conexión que ya no existe: aquí se corrige. */
	async como() {
		const ahora = this.ahora();
		if (ahora === null) {
			await this.contar();
			// El timbre ya lo había dicho y la base no se enteró.
			const cuenta = this.ctx.storage.kv.get<string>('cuenta');
			if (cuenta) await amigos(this.env.CUENTAS).anotar(cuenta, null);
		}
		return ahora;
	}
	async ocultar(si: boolean) {
		if (si) this.ctx.storage.kv.put('oculto', true);
		else this.ctx.storage.kv.delete('oculto');
		await this.contar();
	}
	/** Corta las pestañas de una sesión que se cerró, o todas si se borró la cuenta. */
	async colgar(sesion?: string) {
		if (!sesion) this.ctx.storage.kv.put('oculto', true);
		for (const w of this.ctx.getWebSockets()) if (!sesion || (w.deserializeAttachment() as Puesto).sesion === sesion) w.close(4003, 'Se cerró la sesión');
		if (sesion) return;
		await this.contar();
		await this.ctx.storage.deleteAll();
	}
}

let cuentas: Cuentas | undefined;
/** Una pestaña se conecta. Solo entra quien tiene la sesión abierta, desde nuestra propia página. */
export async function tocar(r: Request, env: Cloudflare.Env) {
	const no = (estado: number) => new Response(null, { status: estado, headers: { 'cache-control': 'no-store' } });
	if (r.headers.get('upgrade') !== 'websocket') return no(426);
	if (r.headers.get('origin') !== new URL(r.url).origin) return no(403);
	const galleta = r.headers.get('cookie')?.match(/(?:^|; *)nini_cuenta=([\w-]{20,80})(?:;|$)/)?.[1];
	const s = galleta ? await (cuentas ??= new Cuentas(env.CUENTAS)).sesion(galleta) : null;
	const p = s && (await amigos(env.CUENTAS).persona(s.cuenta));
	if (!s || !p || p.vetado) return no(401);
	return timbre(env, s.cuenta).fetch(new Request(r, { headers: { upgrade: 'websocket', 'x-cuenta': s.cuenta, 'x-sesion': s.huella } }));
}
