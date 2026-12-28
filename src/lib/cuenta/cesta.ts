// Lo que corre en el navegador para pagar con Tebex: arma la cesta y devuelve su página de pago.
// La Headless API está hecha para llamarse desde el navegador con la ficha pública.

/** Ficha pública de la tienda (Integrations > API Keys). No es secreta. Vacía, no se puede pagar con Tebex. */
export const TIENDA = '15ohn-4b9b4749b802e0b9c88e65269f319d9d52195889';
const API = 'https://headless.tebex.io/api';
const NO = 'No pudimos abrir la página de pago. No se cobró nada. Prueba en un momento.';

/** Solo rutas de este sitio: nadie arma un enlace que al pagar te lleve a otro lado. */
const nuestra = (ruta: string | null, sitio: string) => {
	const u = URL.canParse(ruta || '/cuenta', sitio) ? new URL(ruta || '/cuenta', sitio) : null;
	return u?.origin === sitio ? u.href : `${sitio}/cuenta`;
};

export async function abrirCesta(q: URLSearchParams, sitio: string, tienda = TIENDA, pedir: typeof fetch = (...a) => fetch(...a)): Promise<string> {
	const paquete = q.get('paquete') ?? '', cuenta = q.get('cuenta') ?? '';
	if (!tienda || !/^\w{1,80}$/.test(paquete) || !/^[\w-]{1,80}$/.test(cuenta)) throw new Error(NO);
	const mandar = async (ruta: string, cuerpo: object) => {
		const r = await pedir(`${API}${ruta}`, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(cuerpo) }).catch(() => null);
		const j = r?.ok ? ((await r.json().catch(() => null)) as { data?: { ident?: string; links?: { checkout?: string } } } | null) : null;
		if (!j) throw new Error(NO);
		return j.data;
	};
	// La cuenta va en los dos lados: es lo único que dice a quién entregarle, y vuelve en el aviso firmado.
	const custom = { cuenta };
	const c = await mandar(`/accounts/${tienda}/baskets`, { complete_url: nuestra(q.get('vuelta'), sitio), cancel_url: nuestra(q.get('atras'), sitio), complete_auto_redirect: true, custom });
	if (!c?.ident || !/^[\w-]+$/.test(c.ident)) throw new Error(NO);
	const lleno = await mandar(`/baskets/${c.ident}/packages`, { package_id: paquete, quantity: 1, custom });
	const pago = lleno?.links?.checkout ?? c.links?.checkout ?? '';
	if (!/^https:\/\/([\w-]+\.)*tebex\.io\//.test(pago)) throw new Error(NO);
	return pago;
}
