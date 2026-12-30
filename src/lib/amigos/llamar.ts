// Cómo se llama al timbre de una cuenta. Va aparte de su clase, que solo existe en Cloudflare: la web también
// pasa por Node al compilar.
import type { Aviso } from './comun.ts';
import type { Timbre } from './timbre.ts';

export const timbre = (env: Cloudflare.Env, cuenta: string) => env.TIMBRE.get(env.TIMBRE.idFromName(cuenta)) as DurableObjectStub<Timbre>;
/** Que un aviso no llegue no es un error: la próxima vez que abra la lista, ahí está. */
export const avisar = (env: Cloudflare.Env, cuentas: string[], a: Aviso) =>
	Promise.all(cuentas.map((c) => timbre(env, c).suena(a).catch((e: unknown) => console.error('timbre', e))));
