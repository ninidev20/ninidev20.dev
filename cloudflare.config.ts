import { bindings, defineConfig, exports, triggers } from 'cf/config';

export default defineConfig({
	worker: {
		// El nombre que tiene en Cloudflare: el timbre se busca por él.
		name: 'ninidev20-dev',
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
			// Un objeto por cuenta: avisa al momento a quien está conectado (src/lib/amigos/timbre.ts).
			TIMBRE: bindings.durableObject({ worker: 'ninidev20-dev', exportName: 'Timbre' }),
			FRENO: bindings.rateLimit({ namespace: '7202', simple: { limit: 60, period: 60 } }),
			// Likes por minuto desde una misma red: de sobra para una persona, poco para inflar un juego.
			FRENO_GUSTOS: bindings.rateLimit({ namespace: '7203', simple: { limit: 15, period: 60 } }),
			// Lo que una cuenta puede tocar de su lista de amigos en un minuto.
			FRENO_AMIGOS: bindings.rateLimit({ namespace: '7204', simple: { limit: 40, period: 60 } }),
			// Escribirle a un amigo y marcar lo leído. Mensajes son 20 por minuto a cada quien (amigos.ts).
			FRENO_CHARLA: bindings.rateLimit({ namespace: '7205', simple: { limit: 90, period: 60 } }),
			GITHUB_SECRETO: bindings.secret(),
			RESEND_LLAVE: bindings.secret(),
			TEBEX_AVISOS: bindings.secret()
		},
		// Una vez al día, de madrugada en Panamá, se borra lo que ya venció (src/lib/amigos/entrada.ts).
		triggers: [triggers.scheduled({ schedule: '17 8 * * *' })],
		exports: { Timbre: exports.durableObject({ storage: 'sqlite' }) },
		// Los errores se registran; cada pedido no: ese registro lleva la IP, y /privacidad promete no guardarla.
		observability: { enabled: true, logs: { enabled: true, invocationLogs: false } }
	}
});
