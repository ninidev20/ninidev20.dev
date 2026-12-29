import { redirect } from '@sveltejs/kit';
import { destinos } from '#lib/destinos.ts';

// El catálogo se llamaba /games/ hasta que Ricardo lo bautizó Recreo (2026-12-28). Los enlaces viejos siguen sirviendo.
export const prerender = true;
export const trailingSlash = 'always';

export const GET = () => redirect(308, destinos.juegos.href);
