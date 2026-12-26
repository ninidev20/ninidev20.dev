import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
	worker: {
		name: 'ninidev20',
		compatibilityDate: '2026-12-09',
		domains: ['ninidev20.dev'],
		workersDev: true,
		previewUrls: true,
		// La cuenta única de los juegos. Sin id, el primer despliegue crea la base.
		env: { CUENTAS: bindings.d1({ name: 'ninidev20-cuentas' }) },
		observability: { enabled: true }
	}
});
