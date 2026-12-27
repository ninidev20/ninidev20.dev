import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
	worker: {
		name: 'ninidev20',
		compatibilityDate: '2026-12-09',
		domains: ['ninidev20.dev'],
		// Solo ninidev20.dev: lo que se apague en el panel vuelve a prenderse con cada publicación si aquí dice otra cosa.
		workersDev: false,
		previewUrls: false,
		// La cuenta única de los juegos. Sin id, el primer despliegue crea la base.
		// Los secretos se declaran aquí sin su valor, que vive en Cloudflare: sin esto, el despliegue falla.
		env: { CUENTAS: bindings.d1({ name: 'ninidev20-cuentas' }), GITHUB_SECRETO: bindings.secret(), RESEND_LLAVE: bindings.secret(), TEBEX_AVISOS: bindings.secret() },
		observability: { enabled: true }
	}
});
