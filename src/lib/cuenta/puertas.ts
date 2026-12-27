// Las tres puertas para entrar: Google, GitHub y el PIN al correo. Cada una dice quién llegó, ya
// comprobado; de la cuenta se encarga cuentas.ts. Una puerta sin configurar no sale en la página.
import { Malo } from './cuentas.ts';

export interface Persona {
	puerta: 'google' | 'github' | 'correo';
	sujeto: string;
	correo: string;
	nombre: string;
}
/** Los identificadores no son secretos. GITHUB_SECRETO y RESEND_LLAVE sí: viven en Cloudflare. */
export const IDS = { google: '85076862217-unq6rknpb04raq067ki3q510k1tddgb6.apps.googleusercontent.com', github: 'Ov23liJDi8bMxG7c9c7q' };
export const REMITENTE = 'NiniDev20 <cuenta@ninidev20.dev>';

export interface Llaves {
	GITHUB_SECRETO?: string;
	RESEND_LLAVE?: string;
	/** Con esto firma Polar sus avisos de pago. Sin él no se venden monedas. */
	POLAR_AVISOS?: string;
}
export const abiertas = (e: Llaves, ids = IDS) => ({
	google: ids.google || null,
	github: (e.GITHUB_SECRETO && ids.github) || null,
	correo: !!e.RESEND_LLAVE
});

const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const json = <T>(s: string) => JSON.parse(new TextDecoder().decode(bytes(s))) as T;
const NO = 'No pudimos comprobar tu cuenta de Google. Prueba otra vez.';

/** Google manda una ficha firmada: se comprueba la firma, para quién es, cuándo vence y que la pidió esta página. */
export async function porGoogle(ficha: unknown, nonce: unknown, cliente = IDS.google, pedir: typeof fetch = (...a) => fetch(...a), ahora = Date.now()): Promise<Persona> {
	try {
		if (!cliente || typeof ficha !== 'string' || ficha.length > 5000 || typeof nonce !== 'string' || nonce.length < 20) throw 0;
		const [cabeza, cuerpo, firma] = ficha.split('.');
		const { kid, alg } = json<{ kid: string; alg: string }>(cabeza);
		if (alg !== 'RS256') throw 0;
		const { keys } = (await (await pedir('https://www.googleapis.com/oauth2/v3/certs')).json()) as { keys: (JsonWebKey & { kid: string })[] };
		const jwk = keys.find((k) => k.kid === kid);
		if (!jwk) throw 0;
		const llave = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
		if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', llave, bytes(firma), new TextEncoder().encode(`${cabeza}.${cuerpo}`)))) throw 0;
		const p = json<{ iss: string; aud: string; exp: number; nonce?: string; sub: string; email?: string; email_verified?: boolean; given_name?: string; name?: string }>(cuerpo);
		if (!['https://accounts.google.com', 'accounts.google.com'].includes(p.iss) || p.aud !== cliente || p.exp * 1000 < ahora || p.nonce !== nonce) throw 0;
		if (!p.sub || !p.email || p.email_verified !== true) throw 0;
		return { puerta: 'google', sujeto: p.sub, correo: p.email.toLowerCase(), nombre: p.given_name ?? p.name ?? p.email.split('@')[0] };
	} catch {
		throw new Malo(400, NO);
	}
}

export async function porGitHub(codigo: unknown, secreto: string | undefined, cliente = IDS.github, pedir: typeof fetch = (...a) => fetch(...a)): Promise<Persona> {
	const mal = new Malo(400, 'No pudimos comprobar tu cuenta de GitHub. Prueba otra vez.');
	if (!cliente || !secreto || typeof codigo !== 'string' || codigo.length > 200) throw mal;
	const t = (await (
		await pedir('https://github.com/login/oauth/access_token', {
			method: 'POST',
			headers: { accept: 'application/json', 'content-type': 'application/json' },
			body: JSON.stringify({ client_id: cliente, client_secret: secreto, code: codigo })
		})
	).json().catch(() => ({}))) as { access_token?: string };
	if (!t.access_token) throw mal;
	const leer = async <T>(ruta: string) => {
		const r = await pedir(`https://api.github.com${ruta}`, { headers: { authorization: `Bearer ${t.access_token}`, accept: 'application/vnd.github+json', 'user-agent': 'ninidev20.dev' } });
		if (!r.ok) throw mal;
		return (await r.json()) as T;
	};
	const [yo, correos] = await Promise.all([leer<{ id: number; login: string }>('/user'), leer<{ email: string; primary: boolean; verified: boolean }[]>('/user/emails')]);
	const c = correos.find((x) => x.primary && x.verified);
	if (!c) throw new Malo(400, 'Tu correo de GitHub no está verificado. Verifícalo allá o entra de otra forma.');
	return { puerta: 'github', sujeto: String(yo.id), correo: c.email.toLowerCase(), nombre: yo.login };
}

export async function mandarPin(correo: string, pin: string, llave: string | undefined, pedir: typeof fetch = (...a) => fetch(...a)) {
	if (!llave) throw new Malo(503, 'Todavía no podemos mandar correos. Entra de otra forma.');
	const r = await pedir('https://api.resend.com/emails', {
		method: 'POST',
		headers: { authorization: `Bearer ${llave}`, 'content-type': 'application/json' },
		body: JSON.stringify({
			from: REMITENTE,
			to: [correo],
			subject: `${pin} es tu PIN de NiniDev20`,
			text: `Tu PIN para entrar a NiniDev20 es ${pin}. Dura diez minutos.\n\nSi no lo pediste tú, no hagas nada: nadie entra sin él.`,
			html: `<div style="font:16px/1.5 system-ui,sans-serif;color:#1e1d2c;max-width:28rem"><p>Tu PIN para entrar a NiniDev20:</p><p style="font:700 34px/1 ui-monospace,monospace;letter-spacing:6px;margin:20px 0">${pin}</p><p>Dura diez minutos.</p><p style="color:#54536a">Si no lo pediste tú, no hagas nada: nadie entra sin él.</p></div>`
		})
	}).catch(() => null);
	if (!r?.ok) {
		console.error('correo', r?.status);
		throw new Malo(502, 'El correo no salió. Prueba en un momento o entra de otra forma.');
	}
}
