<script lang="ts">
	import { onMount } from 'svelte';
	import Seo from '#lib/Seo.svelte';
	import Biblioteca from '#lib/cuenta/Biblioteca.svelte';
	import Ninarios from '#lib/cuenta/Ninarios.svelte';
	import { beneficioDe, juegoDe, volverA, type JuegoDeCuenta } from '#lib/cuenta/catalogo.ts';
	import * as puente from '#lib/cuenta/puente.ts';
	import { leer as leerAmigos, olvidar as olvidarAmigos } from '#lib/amigos/casa.svelte.ts';
	import * as mios from '#lib/gustos/mios.svelte.ts';
	import { iconosRedes } from '#lib/iconosRedes.ts';
	import { correo as contacto } from '#lib/sitio.ts';

	let estado = $state<puente.Estado | null>(null);
	let falla = $state('');
	let ocupado = $state(false);
	/** Vino a comprar este juego, o vuelve de pagarlo. */
	let comprar = $state<JuegoDeCuenta | undefined>();
	let gracias = $state<JuegoDeCuenta | undefined>();
	let compra = $state<'' | 'buscando' | 'lista' | 'falta'>('');
	let ficha = '';
	/** Con quién se paga: al ir, para probar a alguien que aún no cobra; al volver, quien cobró. */
	let con = $state('');
	/** Vino a comprar un juego que todavía no se vende. */
	let espera = $state<JuegoDeCuenta | undefined>();
	let por = $state('');
	/** El juego que lo mandó a entrar: al terminar, se vuelve ahí. */
	let vuelve = $state<JuegoDeCuenta | undefined>();
	/** Vino de la tienda de ese juego: se vuelve a la tienda y no al principio. */
	let aTienda = false;
	let yendo = $state(false);
	/** Vino de otra página nuestra a entrar, y vuelve allá. */
	let volver = false;
	/** Vuelve de pagar ninarios: cuántos tenía antes. Con -1 no viene de eso. */
	let tenia = $state(-1);
	let llegaron = $state<'' | 'buscando' | 'lista' | 'falta'>('');
	let correo = $state('');
	/** A dónde se mandó el PIN; vacío, todavía no se pide. */
	let enviado = $state('');
	let pin = $state('');
	let nombre = $state('');
	let clave = $state('');
	let aviso = $state('');
	let segura = $state(false);
	const cuenta = $derived(estado?.cuenta ?? null);
	const puertas = $derived(estado?.puertas);
	const cobra = $derived([...new Set(Object.values(estado?.ventas ?? {}).map((v) => v.cobra))].join(' o ') || 'la empresa de pagos');
	const pronto = (j: JuegoDeCuenta | undefined) => !!j && !con && !!estado?.ventas[j.id]?.pronto;
	/** Un juego que se vendió con Polar: solo esos traen una clave que se puede mudar de cuenta. */
	const conClave = $derived(Object.keys(estado?.ventas ?? {}).map(juegoDe).find((j) => j && beneficioDe(j) && !cuenta?.juegos.includes(j.id)));

	onMount(() => {
		const v = puente.vuelta();
		const q = new URLSearchParams(v ? v.busca : location.search);
		comprar = juegoDe(q.get('comprar'));
		gracias = juegoDe(q.get('gracias'));
		ficha = q.get('customer_session_token') ?? '';
		con = q.get('con') ?? '';
		por = q.get('por') ?? '';
		vuelve = volverA(q);
		volver = q.get('volver') === 'amigos';
		aTienda = q.has('tienda');
		if (/^\d{1,9}$/.test(q.get('tenia') ?? '')) tenia = Number(q.get('tenia'));
		// Ni la ficha del comprador ni la vuelta de Google se quedan a la vista o en el historial.
		if (ficha || v) history.replaceState(history.state, '', `/cuenta?${pendiente()}`.replace(/\?$/, ''));
		void hacer(async () => {
			estado = await puente.leer();
			if (v) poner(await v.entrar());
			await seguir(!!v);
		});
	});
	/** Lo que vino a hacer, para no perderlo al ir y volver. */
	function pendiente() {
		const q = new URLSearchParams();
		if (gracias) q.set('gracias', gracias.id);
		else if (comprar) q.set('comprar', comprar.id);
		if (con) q.set('con', con);
		if (por) q.set('por', por);
		if (vuelve) q.set('volver', vuelve.id);
		if (volver) q.set('volver', 'amigos');
		if (vuelve && aTienda) q.set('tienda', '');
		if (tenia >= 0) q.set('tenia', String(tenia));
		return q;
	}
	const ir = (puerta: 'google' | 'github', cliente: string) => {
		ocupado = true;
		// La compra pendiente viaja en la memoria de la pestaña, no en la dirección.
		const q = pendiente();
		if (ficha) q.set('customer_session_token', ficha);
		puente.ir(puerta, cliente, q.toString());
	};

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
	const poner = (c: puente.Estado['cuenta']) => (estado = { ...estado!, cuenta: c });
	const pasar = (como: () => Promise<puente.Estado['cuenta']>) =>
		hacer(async () => {
			poner(await como());
			await seguir(true);
		});

	/** Ya con cuenta: se sigue con lo que vino a hacer. `recien`: acaba de entrar, no traía la sesión abierta. */
	async function seguir(recien: boolean) {
		if (!cuenta) return mios.olvidar();
		// Los likes y favoritos de este navegador pasan a la cuenta. Si falla, será en la próxima visita.
		const gustos = mios.entrar().catch(() => {});
		// Quien ya tenía la sesión abierta vino a ver su cuenta: ese se queda, con un botón para volver.
		if (vuelve && recien) {
			yendo = true;
			await Promise.race([gustos, new Promise((r) => setTimeout(r, 1500))]);
			return location.replace(vuelve.jugar + (aTienda && vuelve.tienda ? '?tienda' : ''));
		}
		if (volver) return location.replace('/amigos');
		// Si tiene lista de amigos, este navegador empieza a recibir sus avisos.
		void leerAmigos();
		if (comprar && pronto(comprar) && !cuenta.juegos.includes(comprar.id)) espera = comprar;
		else if (comprar && (con || estado?.ventas[comprar.id]) && !cuenta.juegos.includes(comprar.id)) {
			location.href = await puente.pagar(comprar.id, con || undefined);
			return;
		}
		comprar = undefined;
		if (tenia >= 0) return esperarNinarios();
		if (!gracias) return;
		if (cuenta.juegos.includes(gracias.id)) return void (compra = 'lista');
		compra = 'buscando';
		// Tebex le avisa a nuestro servidor: aquí solo se espera a que el juego aparezca.
		for (let i = 0; por === 'tebex' && i < 12; i++) {
			if (i) await new Promise((r) => setTimeout(r, 2500));
			const n = await puente.leer().catch(() => null);
			if (n?.cuenta?.juegos.includes(gracias.id)) {
				estado = n;
				return void (compra = 'lista');
			}
		}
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
	/** Los ninarios los abona el aviso firmado: aquí solo se espera a que suba el saldo. */
	async function esperarNinarios() {
		llegaron = 'buscando';
		for (let i = 0; i < 12; i++) {
			if (i) await new Promise((r) => setTimeout(r, 2500));
			const n = i ? await puente.leer().catch(() => null) : estado;
			if (n?.cuenta) estado = n;
			if ((n?.cuenta?.bolsa?.saldo ?? 0) > tenia) return void (llegaron = 'lista');
		}
		llegaron = 'falta';
	}
	const pagarNinarios = (paquete: string) =>
		hacer(async () => {
			location.href = await puente.pagarNinarios(paquete, con || undefined);
		});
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
		<label for="clave">Clave de tu compra (empieza por NOCTARA-)</label>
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
	{:else if yendo && vuelve}
		<h1>Volviendo a {vuelve.nombre}…</h1>
		<p><a class="boton" href={vuelve.jugar} rel="external">Seguir jugando</a></p>
	{:else if !cuenta}
		<h1>{gracias ? `Falta un paso para abrir ${gracias.nombre}` : pronto(comprar) ? `${comprar!.nombre} sale a la venta muy pronto` : comprar ? `Entra para comprar ${comprar.nombre}` : vuelve ? `Entra y sigue en ${vuelve.nombre}` : 'Una cuenta para todos los juegos'}</h1>
		<p class="entrada">
			{gracias ? 'Entra con la misma cuenta con la que empezaste la compra.' : pronto(comprar) ? 'Todavía no se puede comprar, pero la demo es gratis. Si entras a tu cuenta, tu partida se guarda para cuando abra.' : 'Tu biblioteca, tus partidas y tus logros te siguen a cualquier aparato.'}
		</p>
		{#if enviado}
			<form class="caja" onsubmit={(e) => { e.preventDefault(); void pasar(() => puente.usarPin(enviado, pin)); }}>
				<p>Te mandamos un PIN de seis números a <b>{enviado}</b>. Si no lo ves, mira en spam.</p>
				<label for="pin">PIN</label>
				<div class="campo">
					<!-- svelte-ignore a11y_autofocus -->
					<input id="pin" class="codigo" bind:value={pin} inputmode="numeric" autocomplete="one-time-code" maxlength="7" required autofocus />
					<button class="boton principal" disabled={ocupado}>Entrar</button>
				</div>
			</form>
			<button class="boton" onclick={() => { enviado = pin = falla = ''; }}>Usar otro correo</button>
		{:else if puertas && (puertas.google || puertas.github || puertas.correo)}
			<div class="puertas">
				{#if puertas.google}<button class="boton" disabled={ocupado} onclick={() => ir('google', puertas.google!)}>
					<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.700 1.200 9.200 3.600l6.900-6.900C35.900 2.400 30.500 0 24 0 14.600 0 6.500 5.400 2.600 13.200l8 6.200C12.400 13.700 17.700 9.500 24 9.500z" /><path fill="#4285F4" d="M47 24.600c0-1.600-.2-3.100-.4-4.600H24v9h12.900c-.6 3-2.200 5.500-4.800 7.200l7.700 6C44.400 38 47 31.800 47 24.600z" /><path fill="#FBBC05" d="M10.500 28.600A14.500 14.500 0 0 1 9.800 24c0-1.600.3-3.100.7-4.600l-8-6.200A24 24 0 0 0 0 24c0 3.900.9 7.500 2.600 10.800l7.900-6.200z" /><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.500-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-8 6.200C6.500 42.600 14.600 48 24 48z" /></svg>
					Continuar con Google
				</button>{/if}
				{#if puertas.github}<button class="boton" disabled={ocupado} onclick={() => ir('github', puertas.github!)}>
					<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d={iconosRedes.GitHub} /></svg>
					Continuar con GitHub
				</button>{/if}
			</div>
			{#if puertas.correo}
				<form class="caja" onsubmit={(e) => { e.preventDefault(); void hacer(async () => (enviado = await puente.pedirPin(correo))); }}>
					<label for="correo">{puertas.google || puertas.github ? 'O con tu correo' : 'Tu correo'}</label>
					<div class="campo">
						<input id="correo" type="email" bind:value={correo} autocomplete="email" placeholder="tu@correo.com" maxlength="254" required />
						<button class="boton principal" disabled={ocupado}>Mandarme un PIN</button>
					</div>
				</form>
			{/if}
			<p class="nota">Si es tu primera vez, la cuenta se crea sola. No hay contraseña que recordar.</p>
		{:else}
			<p class="caja">Las cuentas abren muy pronto. Mientras tanto, todos los juegos se juegan sin cuenta.</p>
		{/if}
		<p class="falla" role="alert">{falla}</p>
		{#if vuelve}<p><a class="boton" href={vuelve.jugar} rel="external">Volver a {vuelve.nombre} sin entrar</a></p>{/if}
	{:else}
		{#if vuelve}<p><a class="boton principal" href={vuelve.jugar} rel="external">Volver a {vuelve.nombre}</a></p>{/if}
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
					{#if por === 'tebex'}
						<p>Si ya pagaste, no pagues otra vez: a veces la confirmación tarda unos minutos y el juego se abre solo en tu cuenta. Si en una hora no está, escríbenos a <a href="mailto:hola@ninidev20.dev">hola@ninidev20.dev</a> con el número de tu recibo, que empieza por «tbx-».</p>
						<button class="boton principal" onclick={() => location.reload()}>Buscar otra vez</button>
					{:else}
						<p>Abre el correo de Polar, toca «Access purchase» y copia la clave que sale ahí. Pégala aquí y el juego queda en tu cuenta.</p>
						{@render pedirClave(gracias.id)}
					{/if}
				{/if}
			</section>
		{/if}
		{#if espera}
			<section class="caja">
				<h1>{espera.nombre} sale a la venta muy pronto</h1>
				<p>Todavía no se puede comprar. La demo es gratis y tu partida se guarda en esta cuenta para cuando abra.</p>
				<a class="boton principal" href={espera.jugar} rel="external">Jugar la demo</a>
			</section>
		{/if}
		{#if llegaron}
			<section class="caja compra" aria-live="polite">
				{#if llegaron === 'lista'}
					<h1>Llegaron tus {estado.moneda.moneda[1]}</h1>
					<p>Ya los puedes usar en cualquier juego con tienda.</p>
				{:else if llegaron === 'buscando'}
					<h1>Buscando tus {estado.moneda.moneda[1]}…</h1>
					<p>Estamos confirmando tu compra. Toma unos segundos.</p>
				{:else}
					<h1>Tu compra todavía no aparece</h1>
					<p>Si ya pagaste, no pagues otra vez: a veces la confirmación tarda unos minutos. Si en una hora no está, escríbenos a <a href="mailto:{contacto}">{contacto}</a> con el número de tu recibo, que empieza por «tbx-».</p>
					<button class="boton principal" onclick={() => location.reload()}>Buscar otra vez</button>
				{/if}
			</section>
		{/if}
		{#if estado.dueno}<p><a href="/numeros">Cuánta gente juega cada juego</a> · <a href="/reportes">Reportes</a></p>{/if}
		<h2 class="saludo">La biblioteca de {cuenta.nombre}</h2>
		<Biblioteca {cuenta} ventas={estado.ventas} />
		{#if estado.moneda.abierta || cuenta.bolsa?.saldo || con}
			<Ninarios saldo={cuenta.bolsa?.saldo ?? 0} moneda={estado.moneda} ensaya={!!con} {ocupado} pagar={pagarNinarios} />
		{/if}

		{#if conClave && compra !== 'falta'}
			<h2>¿Compraste {conClave.nombre} con otra cuenta?</h2>
			<p>Abre el correo de tu compra, toca «Access purchase» y copia la clave. Al pegarla aquí, la compra pasa a esta cuenta. La otra cuenta se queda sin ella.</p>
			{@render pedirClave(conClave.id)}
		{/if}

		<h2>Tus datos</h2>
		<p>Entras con <b>{cuenta.correo}</b>.</p>
		<form onsubmit={(e) => { e.preventDefault(); void hacer(async () => { poner(await puente.renombrar(nombre)); nombre = ''; aviso = 'Apodo cambiado.'; }); }}>
			<label for="nombre">Cambiar tu apodo</label>
			<div class="campo">
				<input id="nombre" bind:value={nombre} placeholder={cuenta.nombre} maxlength="24" autocomplete="nickname" required />
				<button class="boton" disabled={ocupado}>Cambiar</button>
			</div>
		</form>
		<p class="falla" role="alert">{falla}</p>
		<p role="status">{aviso}</p>

		<div class="fila final">
			<button class="boton" disabled={ocupado} onclick={() => hacer(async () => { await puente.salir(); mios.olvidar(); olvidarAmigos(); poner(null); })}>Cerrar sesión</button>
			{#if !segura}<button class="boton" onclick={() => (segura = true)}>Borrar mi cuenta</button>{/if}
		</div>
		{#if segura}
			<div class="caja">
				<p>Se borran tu correo, tu apodo, tus partidas guardadas, tus logros de la biblioteca, tus likes, tus favoritos, tu lista de amigos y lo que tengas de ninarios, pinturas y pases. No se puede deshacer. Si compraste un juego, guarda el recibo: con él lo recuperas.</p>
				<div class="fila">
					<button class="boton" disabled={ocupado} onclick={() => hacer(async () => { await puente.borrar(); mios.olvidar(); olvidarAmigos(); segura = false; poner(null); })}>Sí, borrarla</button>
					<button class="boton principal" onclick={() => (segura = false)}>Mejor no</button>
				</div>
			</div>
		{/if}
	{/if}
	<p class="nota">
		<a href="/terminos">Precios y términos</a> de los juegos. Noctara tiene además su <a href="/noctara/precio" rel="external">precio</a>, sus <a href="/noctara/terminos" rel="external">términos</a> y su <a href="/noctara/privacidad" rel="external">privacidad</a>. Quien paga debe tener al menos 16 años. Ayuda con tu compra: <a href="mailto:{contacto}">{contacto}</a>.
	</p>
	<details class="privado">
		<summary>Qué guardamos</summary>
		<p>Tu correo, tu apodo, qué juegos compraste y con qué pago, los ninarios que pagaste y en qué los usaste, tus partidas, los juegos a los que les diste like o agregaste a favoritos, y tu lista de amigos con tu usuario. De Google o GitHub solo nos llegan tu correo, tu nombre y un número que te identifica allá: no podemos ver ni tocar nada más. No vemos tu tarjeta: la cobra {cobra}. Usamos una sola galleta, para recordar que entraste. Aparte contamos cuánta gente juega, sin tu cuenta de por medio: está en <a href="/privacidad">privacidad</a>.</p>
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
	.puertas {
		display: grid;
		gap: 0.7rem;
		margin-bottom: 1.25rem;
	}
	.puertas .boton {
		gap: 0.75rem;
		width: 100%;
		background: #fff;
		border-color: #fff;
		color: #1e1d2c;
	}
	.puertas .boton:hover {
		background: #ece8f6;
	}
	.codigo {
		font-family: var(--fuente-codigo);
		letter-spacing: 0.08em;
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
