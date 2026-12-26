<script lang="ts">
	import { onMount } from 'svelte';
	import Seo from '#lib/Seo.svelte';
	import Biblioteca from '#lib/cuenta/Biblioteca.svelte';
	import { juegoDe, type JuegoDeCuenta } from '#lib/cuenta/catalogo.ts';
	import * as puente from '#lib/cuenta/puente.ts';

	let estado = $state<puente.Estado | null>(null);
	let falla = $state('');
	let ocupado = $state(false);
	let llaves = $state(true);
	/** Vino a comprar este juego, o vuelve de pagarlo. */
	let comprar = $state<JuegoDeCuenta | undefined>();
	let gracias = $state<JuegoDeCuenta | undefined>();
	let compra = $state<'' | 'buscando' | 'lista' | 'falta'>('');
	let ficha = '';
	let nombre = $state('');
	let codigo = $state('');
	let clave = $state('');
	let codigoMio = $state('');
	let aviso = $state('');
	let segura = $state(false);
	const cuenta = $derived(estado?.cuenta ?? null);
	const enVenta = $derived(Object.keys(estado?.ventas ?? {}).map(juegoDe).find((j) => j && !cuenta?.juegos.includes(j.id)));

	onMount(() => {
		llaves = puente.hayLlaves();
		const q = new URLSearchParams(location.search);
		comprar = juegoDe(q.get('comprar'));
		gracias = juegoDe(q.get('gracias'));
		ficha = q.get('customer_session_token') ?? '';
		// La ficha del comprador no se queda a la vista ni en el historial.
		if (ficha) history.replaceState(history.state, '', `/cuenta?gracias=${gracias?.id ?? ''}`);
		void hacer(async () => {
			estado = await puente.leer();
			await seguir();
		});
	});

	async function hacer(que: () => Promise<unknown>) {
		if (ocupado) return;
		ocupado = true;
		falla = aviso = '';
		try {
			await que();
		} catch (e) {
			falla = (e as Error).message;
		}
		ocupado = false;
	}
	const poner = (c: puente.Estado['cuenta']) => (estado = { ventas: estado?.ventas ?? {}, cuenta: c });
	const pasar = (como: () => Promise<puente.Estado['cuenta']>) =>
		hacer(async () => {
			poner(await como());
			await seguir();
		});

	/** Ya con cuenta: se sigue con lo que vino a hacer. */
	async function seguir() {
		if (!cuenta) return;
		if (comprar && estado?.ventas[comprar.id] && !cuenta.juegos.includes(comprar.id) && comprar.venta) {
			location.href = comprar.venta.pago;
			return;
		}
		comprar = undefined;
		if (!gracias) return;
		if (cuenta.juegos.includes(gracias.id)) return void (compra = 'lista');
		compra = 'buscando';
		// Polar puede tardar unos segundos en entregar la compra.
		for (let i = 0; ficha && i < 6; i++) {
			if (i) await new Promise((r) => setTimeout(r, 2500));
			try {
				poner(await puente.reclamar(gracias.id, { ficha }));
				return void (compra = 'lista');
			} catch {
				// Se intenta otra vez.
			}
		}
		compra = 'falta';
	}
	const traer = (e: SubmitEvent, id: string) => {
		e.preventDefault();
		void hacer(async () => {
			poner(await puente.reclamar(id, { clave }));
			clave = '';
			if (gracias) compra = 'lista';
			else aviso = `${juegoDe(id)?.nombre} ya está en tu cuenta.`;
		});
	};
</script>

<Seo titulo="Tu cuenta · NiniDev20" descripcion="Una sola cuenta para todos los juegos de NiniDev20: tu biblioteca, tus partidas y tus logros." />

{#snippet pedirClave(id: string)}
	<form onsubmit={(e) => traer(e, id)}>
		<label for="clave">Clave que llegó a tu correo</label>
		<div class="campo">
			<input id="clave" bind:value={clave} autocomplete="off" spellcheck="false" required maxlength="100" />
			<button class="boton" disabled={ocupado}>Agregar</button>
		</div>
	</form>
{/snippet}

<main class="pagina" aria-busy={!estado && !falla}>
	{#if !estado}
		<h1>Tu cuenta</h1>
		{#if falla}<p role="alert">{falla}</p><button class="boton" onclick={() => location.reload()}>Probar otra vez</button>
		{:else}<p>Buscando tu cuenta…</p><noscript><p>La cuenta necesita JavaScript.</p></noscript>{/if}
	{:else if !cuenta}
		<h1>{gracias ? `Falta un paso para abrir ${gracias.nombre}` : comprar ? `Crea tu cuenta y compra ${comprar.nombre}` : 'Una cuenta para todos los juegos'}</h1>
		<p class="entrada">
			{gracias ? 'Entra con la misma cuenta con la que empezaste la compra.' : 'Tu biblioteca, tus partidas y tus logros te siguen a cualquier aparato.'}
		</p>
		{#if llaves}
			<form class="caja" onsubmit={(e) => { e.preventDefault(); void pasar(() => puente.crear(nombre)); }}>
				<label for="nombre">¿Cómo te decimos?</label>
				<div class="campo">
					<input id="nombre" bind:value={nombre} maxlength="24" autocomplete="nickname" required />
					<button class="boton principal" disabled={ocupado}>Crear cuenta</button>
				</div>
				<p class="nota">Se abre con la huella, la cara o el PIN de tu aparato. Sin correo ni contraseña.</p>
			</form>
			<button class="boton" disabled={ocupado} onclick={() => pasar(puente.entrar)}>Ya tengo cuenta</button>
		{:else}
			<p class="caja">Este navegador no puede guardar la llave de tu cuenta. Abre esta página en Chrome, Safari, Edge o Firefox. Si llegaste desde Instagram, busca «Abrir en el navegador».</p>
		{/if}
		<details>
			<summary>Entrar con un código de otro aparato</summary>
			<p>En el aparato donde ya entraste, abre tu cuenta y toca «Dame un código».</p>
			<form onsubmit={(e) => { e.preventDefault(); void pasar(() => puente.usarCodigo(codigo)); }}>
				<label for="codigo">Código</label>
				<div class="campo">
					<input id="codigo" class="codigo" bind:value={codigo} placeholder="ABCD-2345" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" maxlength="12" required />
					<button class="boton" disabled={ocupado}>Entrar</button>
				</div>
			</form>
		</details>
		<p class="falla" role="alert">{falla}</p>
	{:else}
		{#if gracias && compra}
			<section class="caja compra" aria-live="polite">
				{#if compra === 'lista'}
					<h1>{gracias.nombre} es tuyo</h1>
					<p>Tu partida te espera donde la dejaste.</p>
					<a class="boton principal" href={gracias.jugar} rel="external">Seguir jugando</a>
				{:else if compra === 'buscando'}
					<h1>Abriendo {gracias.nombre}…</h1>
					<p>Estamos confirmando tu compra. Toma unos segundos.</p>
				{:else}
					<h1>Tu compra todavía no aparece</h1>
					<p>Polar te mandó un correo con la clave. Pégala aquí y el juego queda en tu cuenta.</p>
					{@render pedirClave(gracias.id)}
				{/if}
			</section>
		{/if}
		<h2 class="saludo">La biblioteca de {cuenta.nombre}</h2>
		<Biblioteca {cuenta} ventas={estado.ventas} />

		{#if enVenta && compra !== 'falta'}
			<h2>¿Compraste {enVenta.nombre} con otra cuenta?</h2>
			<p>Pega la clave de tu correo y la compra pasa a esta. La otra cuenta se queda sin ella.</p>
			{@render pedirClave(enVenta.id)}
		{/if}

		<h2>Entrar desde otro aparato</h2>
		{#if codigoMio}
			<p>Escribe este código allá. Dura diez minutos y sirve una vez.</p>
			<output class="codigo grande">{codigoMio}</output>
		{:else}
			<p>Un código abre tu cuenta en otro teléfono o computadora. No se lo pases a nadie.</p>
			<button class="boton" disabled={ocupado} onclick={() => hacer(async () => (codigoMio = await puente.darCodigo()))}>Dame un código</button>
		{/if}
		{#if llaves}
			<h2>Tus llaves</h2>
			<p>
				{cuenta.llaves.length === 1 ? 'Tienes una sola llave. Si pierdes ese aparato, puedes quedarte sin entrar: agrega otra.' : `Tienes ${cuenta.llaves.length} llaves.`}
			</p>
			<button class="boton" disabled={ocupado} onclick={() => hacer(async () => { poner(await puente.agregarLlave()); aviso = 'Llave agregada.'; })}>Agregar una llave</button>
		{/if}
		<p class="falla" role="alert">{falla}</p>
		<p role="status">{aviso}</p>

		<div class="fila final">
			<button class="boton" disabled={ocupado} onclick={() => hacer(async () => { await puente.salir(); poner(null); })}>Cerrar sesión</button>
			{#if !segura}<button class="boton" onclick={() => (segura = true)}>Borrar mi cuenta</button>{/if}
		</div>
		{#if segura}
			<div class="caja">
				<p>Se borran tu apodo, tus partidas guardadas y tus logros de la biblioteca. No se puede deshacer. Si compraste algo, guarda la clave de tu correo.</p>
				<div class="fila">
					<button class="boton" disabled={ocupado} onclick={() => hacer(async () => { await puente.borrar(); segura = false; poner(null); })}>Sí, borrarla</button>
					<button class="boton principal" onclick={() => (segura = false)}>Mejor no</button>
				</div>
			</div>
		{/if}
	{/if}
	<details class="privado">
		<summary>Qué guardamos</summary>
		<p>Tu apodo, la llave pública de tu aparato, qué juegos compraste con su clave, y tus partidas. Tu huella y tu cara nunca salen de tu aparato. No vemos tu tarjeta: la cobra Polar. Usamos una sola galleta, para recordar que entraste.</p>
	</details>
</main>

<style>
	.saludo {
		margin-top: 0;
		font-size: clamp(1.9rem, 6vw, 2.6rem);
		overflow-wrap: anywhere;
	}
	.caja {
		margin: 0 0 1.25rem;
		padding: 1.25rem;
		border-radius: 1rem;
		background: var(--superficie);
	}
	.caja p:last-child {
		margin-bottom: 0;
	}
	.compra {
		margin-bottom: 2.5rem;
		box-shadow: inset 0 0 0 2px var(--menta);
	}
	.compra h1 {
		font-size: clamp(1.7rem, 5.5vw, 2.4rem);
	}
	label {
		display: block;
		margin-bottom: 0.4rem;
		font-weight: 600;
	}
	.campo,
	.fila {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
	}
	input {
		flex: 1 1 13rem;
		min-width: 0;
		min-height: 3rem;
		padding: 0 1rem;
		border: 1px solid #6d5c93;
		border-radius: 0.6rem;
		background: var(--fondo);
		color: var(--texto);
		font: inherit;
	}
	button {
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
	button:disabled {
		opacity: 0.6;
		cursor: progress;
	}
	.nota {
		margin: 0.75rem 0 0;
		font-size: 0.98rem;
	}
	.codigo {
		font-family: var(--fuente-codigo);
		letter-spacing: 0.08em;
	}
	.grande {
		display: block;
		font-size: clamp(1.8rem, 9vw, 2.6rem);
		color: var(--menta);
	}
	.falla {
		color: #ffb4a8;
	}
	.falla:empty,
	[role='status']:empty {
		display: none;
	}
	details {
		margin-top: 1.25rem;
	}
	summary {
		display: list-item;
		min-height: 2.75rem;
		padding-block: 0.5rem;
		cursor: pointer;
	}
	.final {
		margin-top: 2.5rem;
	}
	.final + .caja {
		margin-top: 1rem;
	}
	.privado {
		margin-top: 2.5rem;
		border-top: 1px solid var(--borde);
	}
</style>
