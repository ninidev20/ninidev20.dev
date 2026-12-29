import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
	worker: {
		name: 'ninidev20',
		compatibilityDate: '2026-12-09',
		domains: ['ninidev20.dev'],
		// Solo ninidev20.dev: lo que se apague en el panel vuelve a prenderse con cada publicación si aquí dice otra cosa.
		workersDev: false,
		previewUrls: false,
		// CUENTAS es la cuenta única de los juegos. NUMEROS, cuánta gente juega (src/lib/numeros): totales sin
		// nadie adentro, en su propia base. Sin id, el primer despliegue crea cada base.
		// Los secretos se declaran aquí sin su valor, que vive en Cloudflare: sin esto, el despliegue falla.
		env: {
			CUENTAS: bindings.d1({ name: 'ninidev20-cuentas' }),
			NUMEROS: bindings.d1({ name: 'ninidev20-numeros' }),
			FRENO: bindings.rateLimit({ namespace: '7202', simple: { limit: 60, period: 60 } }),
			// Likes por minuto desde una misma red: de sobra para una persona, poco para inflar un juego.
			FRENO_GUSTOS: bindings.rateLimit({ namespace: '7203', simple: { limit: 15, period: 60 } }),
			GITHUB_SECRETO: bindings.secret(),
			RESEND_LLAVE: bindings.secret(),
			TEBEX_AVISOS: bindings.secret()
		},
		// Los errores se registran; cada pedido no: ese registro lleva la IP, y /privacidad promete no guardarla.
		observability: { enabled: true, logs: { enabled: true, invocationLogs: false } }
	}
});
