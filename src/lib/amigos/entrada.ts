// La entrada del Worker (adaptador.ts la pone delante de la web): atiende el timbre y saca su clase.
// @ts-expect-error web.js lo escribe el adaptador al compilar.
import web from './web.js';
import { amigos } from './amigos.ts';
import { tocar } from './timbre.ts';

export { Timbre } from './timbre.ts';
export default {
	fetch: (r: Request, env: Cloudflare.Env, ctx: ExecutionContext) => (new URL(r.url).pathname === '/amigos/timbre' ? tocar(r, env) : web.fetch(r, env, ctx)),
	scheduled: (_: unknown, env: Cloudflare.Env) => amigos(env.CUENTAS).barrer()
};
