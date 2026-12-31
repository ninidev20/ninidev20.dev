<!--
	Tus amigos: la lista, las solicitudes y los ajustes. Es la misma en /amigos y encima de un juego
	(`dentro`), donde va en una sola columna.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { juegos } from '#lib/juegos.ts';
	import Cara from './Cara.svelte';
	import { casa, charla, deEnlace, escuchar, hacer, invitar, leer } from './casa.svelte.ts';
	import Charla from './Charla.svelte';
	import { DIAS_USUARIO, FORMA, inventar, limpio, type Amigo } from './comun.ts';
	import Reporte from './Reporte.svelte';

	let { dentro = false }: { dentro?: boolean } = $props();
	const ENLACE = 'nini.agregar';
	let elegido = $state('');
	let vista = $state<'lista' | 'ajustes'>('lista');
	let usuario = $state('');
	let nuevo = $state('');
	let copiado = $state(false);
	/** Llegó por el enlace de alguien. */
	let deQuien = $state<{ enlace: string; usuario: string; falla: string } | null>(null);
	let reporta = $state<{ usuario: string } | null>(null);
	let segura = $state<'' | 'quitar' | 'bloquear'>('');
	/** En vez de la conversación se ven sus ajustes. */
	let cosas = $state(false);
	let hoja = $state<HTMLDialogElement>();

	const todo = $derived(casa.todo);
	const yo = $derived(todo?.yo ?? null);
	const amigo = $derived(todo?.amigos.find((a) => a.usuario === elegido) ?? null);
	const conectados = $derived(todo?.amigos.filter((a) => a.conectado) ?? []);
	const lejos = $derived(todo?.amigos.filter((a) => !a.conectado) ?? []);
	const enlace = $derived(yo ? `${location.origin}/amigos#de-${yo.enlace}` : '');
	const nombreJuego = (id: string | null) => juegos.find((j) => j.id === id)?.nombre;
	const donde = (a: Amigo) => (!a.conectado ? 'Desconectado' : a.juego ? `Jugando ${nombreJuego(a.juego)}` : 'En línea');

	onMount(() => {
		const de = location.hash.match(/^#de-([\w-]{16})$/)?.[1] ?? recordado();
		if (location.hash) history.replaceState(history.state, '', location.pathname);
		void leer().then(async () => {
			if (!de) return;
			// Primero entra a su cuenta: el enlace espera en esta pestaña.
			if (casa.fuera) return recordar(de);
			recordar('');
			try {
				deQuien = { enlace: de, usuario: await deEnlace(de), falla: '' };
			} catch (e) {
				deQuien = { enlace: de, usuario: '', falla: (e as Error).message };
			}
		});
		return escuchar();
	});
	function recordar(de: string) {
		try {
			if (de) sessionStorage.setItem(ENLACE, de);
			else sessionStorage.removeItem(ENLACE);
		} catch {
			// Sin memoria, toca abrir el enlace otra vez.
		}
	}
	function recordado() {
		try {
			return sessionStorage.getItem(ENLACE);
		} catch {
			return null;
		}
	}
	$effect(() => {
		document.documentElement.dataset.charla = elegido;
		return () => delete document.documentElement.dataset.charla;
	});

	// Quien está abierto puede salir de la lista mientras se mira.
	$effect(() => {
		if (elegido && todo && !amigo) elegido = '';
	});
	$effect(() => {
		if (reporta) hoja?.showModal();
		else hoja?.close();
	});

	const mandar = (e: SubmitEvent, que: () => Promise<unknown>) => {
		e.preventDefault();
		void que();
	};
	async function compartir() {
		try {
			if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ title: 'NiniDev20', text: 'Agrégame a tus amigos para jugar', url: enlace });
			await navigator.clipboard.writeText(enlace);
			copiado = true;
			setTimeout(() => (copiado = false), 2500);
		} catch {
			// Cerró la hoja de compartir.
		}
	}
	function abrir(u: string) {
		elegido = u;
		cosas = false;
		if (!u) charla.con = '';
		segura = '';
		casa.falla = casa.aviso = '';
	}
</script>

{#snippet persona(a: Amigo)}
	<li class="renglon">
		<button class={['persona', { elegida: a.usuario === elegido }]} onclick={() => abrir(a.usuario)}>
			<Cara usuario={a.usuario} conectado={a.conectado} />
			<span class="quien"><b>@{a.usuario}</b><small class={{ juega: a.juego }}>{donde(a)}</small></span>
			{#if a.nuevos}<span class="nuevos">{a.nuevos}<span class="solo-lectores"> {a.nuevos === 1 ? 'nuevo' : 'nuevos'}</span></span>{/if}
		</button>
		{#if yo?.partida}<button class="boton principal chico" disabled={casa.ocupado} onclick={() => invitar(a.usuario)}>Invitar</button>{/if}
	</li>
{/snippet}

<div class={['amigos', { dentro, abierta: amigo }]} aria-busy={!todo && !casa.fuera && !casa.falla}>
	{#if casa.fuera}
		<section class="hueco">
			<h1>Tus amigos</h1>
			<p>Agrega a tus amigos, mira quién está conectado y a qué juega. Hace falta una cuenta; jugar sigue siendo libre.</p>
			<a class="boton principal" href="/cuenta?volver=amigos" target={dentro ? '_blank' : undefined}>Entrar a mi cuenta</a>
			{#if dentro}<p class="nota">Se abre en otra pestaña, y tu partida sigue aquí. Al terminar, <button class="enlace" onclick={() => leer()}>toca aquí</button>.</p>{/if}
		</section>
	{:else if !todo}
		<section class="hueco">
			<h1>Tus amigos</h1>
			{#if casa.falla}<p role="alert">{casa.falla}</p><button class="boton" onclick={() => { casa.falla = ''; void leer(); }}>Probar otra vez</button>
			{:else}<p>Buscando a tus amigos…</p><noscript><p>La lista de amigos necesita JavaScript.</p></noscript>{/if}
		</section>
	{:else if !yo}
		<section class="hueco">
			<h1>Tus amigos</h1>
			{#if todo.apodos?.length}
				<p>Usa tu apodo para que tus amigos te encuentren. Será público en todos los juegos.</p>
				{#each todo.apodos as apodo}
					<button class="boton principal" disabled={casa.ocupado} onclick={() => hacer('usuario', { usuario: apodo })}>Usar @{apodo}</button>
				{/each}
			{:else}
				<p>Tu apodo no está disponible como usuario público. Elige uno para todos los juegos.</p>
			{/if}
			<details open={!todo.apodos?.length}>
				<summary>Elegir otro usuario</summary>
				<form onsubmit={(e) => mandar(e, () => hacer('usuario', { usuario }))}>
					<label for="usuario">Tu usuario</label>
					<div class="campo">
						<input id="usuario" bind:value={usuario} maxlength="17" autocomplete="off" autocapitalize="none" spellcheck="false" aria-describedby="forma" required />
						<button class="boton" type="button" onclick={() => (usuario = inventar())}>Otro</button>
					</div>
					<p class="nota" id="forma">De 3 a 16 letras sin tilde, números o guion bajo.</p>
					<button class="boton principal" disabled={casa.ocupado || !FORMA.test(limpio(usuario))}>Usar este</button>
				</form>
			</details>
			<p class="falla" role="alert">{casa.falla}</p>
		</section>
	{:else}
		<section class="lado" aria-label="Tu lista">
			<header>
				<Cara usuario={yo.usuario} conectado={!yo.oculto} />
				<h1><small>Tú eres</small>@{yo.usuario}</h1>
				<button class="redondo" aria-label={vista === 'ajustes' ? 'Volver a la lista' : 'Ajustes'} aria-pressed={vista === 'ajustes'} onclick={() => { vista = vista === 'ajustes' ? 'lista' : 'ajustes'; nuevo = ''; casa.falla = casa.aviso = ''; }}>
					<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">{#if vista === 'ajustes'}<path d="M6 6l12 12M18 6L6 18" />{:else}<path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2.2" /><circle cx="8" cy="17" r="2.2" />{/if}</svg>
				</button>
			</header>

			{#if vista === 'ajustes'}
				<div class="ajustes">
					<label class="opcion"><input type="checkbox" checked={yo.oculto} disabled={casa.ocupado} onchange={(e) => hacer('ocultarse', { si: e.currentTarget.checked })} /><span>Aparecer desconectado<small>Nadie ve si estás ni a qué juegas. Tú sí los ves.</small></span></label>
					<form onsubmit={(e) => mandar(e, async () => { if (await hacer('usuario', { usuario: nuevo }, 'Listo, ya cambió.')) nuevo = ''; })}>
						<label for="nuevo">Cambiar tu usuario</label>
						<div class="campo"><input id="nuevo" bind:value={nuevo} placeholder={yo.usuario} maxlength="17" autocomplete="off" autocapitalize="none" spellcheck="false" required /><button class="boton" disabled={casa.ocupado || !FORMA.test(limpio(nuevo))}>Cambiar</button></div>
						<p class="nota">Se puede una vez cada {DIAS_USUARIO} días.</p>
					</form>
					<div>
						<p><b>Tu enlace</b></p>
						<p class="nota">Si se lo pasaste a quien no era, haz uno nuevo y el viejo deja de servir.</p>
						<button class="boton" disabled={casa.ocupado} onclick={() => hacer('otro-enlace', {}, 'Listo. El enlace viejo ya no sirve.')}>Hacer uno nuevo</button>
					</div>
					{#if todo.bloqueados.length}
						<div>
							<p><b>Bloqueados</b></p>
							<ul>{#each todo.bloqueados as u (u)}<li class="fila-persona"><span>@{u}</span><button class="boton chico" disabled={casa.ocupado} onclick={() => hacer('desbloquear', { usuario: u })}>Quitar bloqueo</button></li>{/each}</ul>
						</div>
					{/if}
					<div>
						<p><b>¿Alguien te molestó?</b></p>
						<p class="nota">Puedes reportarlo aunque ya no esté en tu lista.</p>
						<button class="boton" onclick={() => { casa.falla = ''; reporta = { usuario: '' }; }}>Reportar a alguien</button>
					</div>
				</div>
			{:else}
				{#if deQuien}
					<div class="caja llega">
						{#if deQuien.falla}<p>{deQuien.falla}</p><button class="boton chico" onclick={() => (deQuien = null)}>Entendido</button>
						{:else if deQuien.usuario === yo.usuario}<p>Ese enlace es el tuyo. Mándaselo a un amigo.</p><button class="boton chico" onclick={() => (deQuien = null)}>Entendido</button>
						{:else}<p><b>@{deQuien.usuario}</b> te pasó su enlace. ¿Quieres agregar a esa persona?</p>
							<div class="fila"><button class="boton principal chico" disabled={casa.ocupado} onclick={async () => { await hacer('pedir', { enlace: deQuien!.enlace }); deQuien = null; }}>Agregar</button><button class="boton chico" onclick={() => (deQuien = null)}>Ahora no</button></div>{/if}
					</div>
				{/if}
				<form class="agregar" onsubmit={(e) => mandar(e, async () => { if (await hacer('pedir', { usuario: nuevo })) nuevo = ''; })}>
					<label for="agrega">Agregar a un amigo</label>
					<div class="campo"><input id="agrega" bind:value={nuevo} placeholder="su usuario" maxlength="17" autocomplete="off" autocapitalize="none" spellcheck="false" required /><button class="boton principal" disabled={casa.ocupado || !FORMA.test(limpio(nuevo))}>Agregar</button></div>
					<button class="boton ancho" type="button" onclick={compartir}>{copiado ? 'Enlace copiado' : 'Pasarle mi enlace'}</button>
				</form>
			{/if}
			{#if !reporta && !amigo}<p class="falla" role="alert">{casa.falla}</p>{/if}
			<p class="aviso" role="status">{casa.aviso}</p>

			{#if vista === 'lista'}
				{#if todo.llegan.length}
					<h2>Quieren ser tus amigos</h2>
					<ul>
						{#each todo.llegan as u (u)}
							<li class="fila-persona"><Cara usuario={u} /><b class="nombre">@{u}</b>
								<span class="fila"><button class="boton principal chico" disabled={casa.ocupado} onclick={() => hacer('aceptar', { usuario: u }, `@${u} y tú ya son amigos.`)}>Aceptar</button><button class="boton chico" disabled={casa.ocupado} onclick={() => hacer('rechazar', { usuario: u })}>No</button><button class="enlace" onclick={() => { casa.falla = ''; reporta = { usuario: u }; }}>Reportar</button></span></li>
						{/each}
					</ul>
				{/if}
				{#if conectados.length}<h2>En línea <span>{conectados.length}</span></h2><ul>{#each conectados as a (a.usuario)}{@render persona(a)}{/each}</ul>{/if}
				{#if lejos.length}<h2>Desconectados <span>{lejos.length}</span></h2><ul>{#each lejos as a (a.usuario)}{@render persona(a)}{/each}</ul>{/if}
				{#if !todo.amigos.length}<p class="vacia">Todavía no tienes amigos aquí. Escribe el usuario de alguien o pásale tu enlace.</p>{/if}
				{#if todo.mandadas.length}
					<h2>Esperando respuesta</h2>
					<ul>{#each todo.mandadas as u (u)}<li class="fila-persona"><Cara usuario={u} /><b class="nombre">@{u}</b><button class="boton chico" disabled={casa.ocupado} onclick={() => hacer('cancelar', { usuario: u })}>Cancelar</button></li>{/each}</ul>
				{/if}
			{/if}
		</section>

		<section class="centro" aria-label={amigo ? `@${amigo.usuario}` : 'Tu amigo'}>
			{#if amigo}
				<header>
					<button class="redondo volver" aria-label="Volver a la lista" onclick={() => abrir('')}><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
					<Cara usuario={amigo.usuario} conectado={amigo.conectado} />
					<h2><span>@{amigo.usuario}</span><small class={{ juega: amigo.juego }}>{donde(amigo)}</small></h2>
					<button class="redondo" aria-label="Silenciar, bloquear o reportar a @{amigo.usuario}" aria-pressed={cosas} onclick={() => { cosas = !cosas; segura = ''; casa.falla = ''; }}><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">{#if cosas}<path d="M6 6l12 12M18 6L6 18" />{:else}<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.4" />{/if}</svg></button>
				</header>
				{#if !cosas}{#key amigo.usuario}<Charla {amigo} />{/key}{:else}
				<div class="cosas">
					<label class="opcion"><input type="checkbox" checked={amigo.callado} disabled={casa.ocupado} onchange={(e) => hacer('callar', { usuario: amigo.usuario, si: e.currentTarget.checked })} /><span>Silenciar<small>Sigue en tu lista, pero sus avisos no te suenan.</small></span></label>
					{#if segura}
						<div class="caja">
							<p>{segura === 'quitar' ? `¿Quitar a @${amigo.usuario}? Tú también sales de su lista. No le avisamos.` : `¿Bloquear a @${amigo.usuario}? Sale de tu lista y no puede volver a pedirte ser amigos. No le avisamos.`}</p>
							<div class="fila"><button class="boton peligro" disabled={casa.ocupado} onclick={() => hacer(segura, { usuario: amigo.usuario }, segura === 'quitar' ? 'Listo, ya no está en tu lista.' : 'Listo. Ya no te puede encontrar.')}>{segura === 'quitar' ? 'Sí, quitar' : 'Sí, bloquear'}</button><button class="boton" onclick={() => (segura = '')}>Mejor no</button></div>
						</div>
					{:else}
						<div class="fila"><button class="boton" onclick={() => (segura = 'quitar')}>Quitar de mi lista</button><button class="boton" onclick={() => (segura = 'bloquear')}>Bloquear</button><button class="boton" onclick={() => { casa.falla = ''; reporta = { usuario: amigo.usuario }; }}>Reportar</button></div>
					{/if}
					{#if !reporta}<p class="falla" role="alert">{casa.falla}</p>{/if}
				</div>
				{/if}
			{:else}
				<p class="vacia">Escoge a un amigo de tu lista.</p>
			{/if}
		</section>
	{/if}
</div>

<dialog bind:this={hoja} onclose={() => (reporta = null)}>
	{#if reporta}<Reporte usuario={reporta.usuario} cierra={() => (reporta = null)} />{/if}
</dialog>

<style>
	.amigos {
		--fondo-cara: #15102a;
		width: min(100% - 2rem, 66rem);
		margin: 1.25rem auto 2.5rem;
		display: grid;
		grid-template-columns: minmax(18rem, 23rem) minmax(0, 1fr);
		grid-template-rows: minmax(0, 1fr);
		height: max(30rem, min(48rem, calc(100dvh - 9rem)));
		border: 1px solid #3a3056;
		border-radius: 1.1rem;
		background: #15102a;
		overflow: clip;
	}
	.lado {
		overflow-y: auto;
		padding: 1.1rem;
		border-right: 1px solid #2c2446;
	}
	.centro {
		display: grid;
		grid-template-rows: auto minmax(0, 1fr);
		min-height: 0;
		min-width: 0;
		background: #100b20;
		--fondo-cara: #100b20;
	}
	.hueco {
		grid-column: 1 / -1;
		width: min(100%, 34rem);
		margin: auto;
		padding: 2rem 1.25rem;
	}
	header {
		display: flex;
		align-items: center;
		gap: 0.8rem;
	}
	.centro header {
		padding: 0.8rem 1.1rem;
		border-bottom: 1px solid #2c2446;
	}
	h1,
	h2 {
		margin: 0;
		font-family: var(--fuente-titulo);
		line-height: 1.15;
		overflow-wrap: anywhere;
	}
	.hueco h1 {
		margin-bottom: 0.8rem;
		font-size: clamp(1.8rem, 6vw, 2.5rem);
	}
	header h1,
	header h2 {
		flex: 1;
		min-width: 0;
		font-size: 1.2rem;
	}
	header small,
	.quien small {
		display: block;
		color: var(--texto-tenue);
		font: 500 0.88rem/1.35 var(--fuente-texto);
	}
	small.juega {
		color: var(--menta);
	}
	.lado > h2 {
		display: flex;
		gap: 0.5rem;
		margin: 1.4rem 0 0.4rem;
		color: var(--texto-suave);
		font-size: 0.95rem;
	}
	.lado > h2 span {
		color: var(--texto-tenue);
	}
	p {
		margin: 0 0 1rem;
		color: var(--texto-suave);
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	button {
		font: inherit;
		cursor: pointer;
	}
	button:disabled {
		opacity: 0.6;
		cursor: default;
	}
	.boton {
		font-weight: 600;
	}
	.persona {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		width: calc(100% + 1rem);
		margin: 0 -0.5rem;
		padding: 0.5rem;
		border: 0;
		border-radius: 0.7rem;
		background: none;
		color: inherit;
		text-align: left;
	}
	.persona:hover,
	.elegida {
		background: #251c40;
		--fondo-cara: #251c40;
	}
	.fila-persona .nombre {
		flex: 1 1 9rem;
	}
	.renglon {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}
	.renglon .persona {
		flex: 1;
		min-width: 0;
		width: auto;
	}
	.nuevos {
		display: grid;
		place-items: center;
		min-width: 1.6rem;
		height: 1.6rem;
		padding: 0 0.45rem;
		border-radius: 999px;
		background: var(--menta);
		color: #17382f;
		font-size: 0.9rem;
		font-weight: 700;
	}
	.quien,
	.nombre {
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
		line-height: 1.25;
	}
	.fila-persona {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 0.75rem;
		padding: 0.45rem 0;
	}
	.fila-persona > span:first-child:last-of-type {
		flex: 1;
	}
	.fila,
	.campo {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}
	.campo {
		flex-wrap: nowrap;
	}
	.chico {
		min-height: 2.75rem;
		padding: 0.4rem 1rem;
		font-size: 0.95rem;
	}
	.ancho {
		width: 100%;
	}
	.redondo {
		flex: none;
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		border: 1px solid transparent;
		border-radius: 50%;
		background: #251c40;
		color: var(--texto);
	}
	.redondo:hover {
		border-color: var(--violeta-claro);
	}
	.redondo svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.volver {
		display: none;
	}
	.enlace {
		min-height: 2.75rem;
		padding: 0 0.3rem;
		border: 0;
		background: none;
		color: var(--lila);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
	.agregar {
		display: grid;
		gap: 0.6rem;
		margin-top: 1.1rem;
	}
	label:not(.opcion) {
		display: block;
		font-weight: 600;
	}
	.agregar label {
		margin-bottom: -0.2rem;
	}
	form .campo {
		margin-top: 0.4rem;
	}
	.agregar .campo {
		margin: 0;
	}
	:is(.amigos, dialog) :global(:is(input:not([type]), textarea)) {
		flex: 1;
		width: 100%;
		min-width: 0;
		min-height: 3rem;
		padding: 0.6rem 0.9rem;
		border: 1px solid #6d5c93;
		border-radius: 0.6rem;
		background: var(--fondo);
		color: var(--texto);
		font: inherit;
	}
	.ajustes {
		display: grid;
		gap: 1.4rem;
		margin-top: 1.1rem;
	}
	.ajustes p {
		margin: 0 0 0.5rem;
	}
	.opcion {
		display: flex;
		align-items: flex-start;
		gap: 0.8rem;
		padding: 0.4rem 0;
		font-weight: 600;
	}
	.opcion input {
		flex: none;
		width: 1.35rem;
		height: 1.35rem;
		margin: 0.15rem 0 0;
		accent-color: var(--violeta);
	}
	.opcion small {
		display: block;
		color: var(--texto-tenue);
		font-size: 0.9rem;
		font-weight: 400;
		line-height: 1.4;
	}
	.cosas {
		padding: 1.1rem;
	}
	.cosas > * + * {
		margin-top: 1rem;
	}
	.caja {
		padding: 1rem;
		border-radius: 0.8rem;
		background: #251c40;
	}
	.caja p {
		margin-bottom: 0.7rem;
		overflow-wrap: anywhere;
	}
	.llega {
		margin-top: 1.1rem;
		box-shadow: inset 0 0 0 2px var(--menta);
	}
	.peligro {
		background: #a02c48;
		border-color: #a02c48;
	}
	.nota,
	.vacia {
		color: var(--texto-tenue);
		font-size: 0.95rem;
	}
	.vacia {
		margin: 1.4rem 0;
	}
	.centro .vacia {
		grid-row: 1 / -1;
		margin: auto;
		padding: 1rem;
		text-align: center;
	}
	.falla,
	.aviso {
		margin: 0.8rem 0 0;
		color: #ffb3c1;
	}
	.aviso {
		color: var(--menta);
	}
	:is(.falla, .aviso):empty {
		display: none;
	}
	dialog {
		width: min(30rem, calc(100vw - 2rem));
		max-height: calc(100dvh - 2rem);
		padding: 1.25rem;
		border: 1px solid #6a587e;
		border-radius: 1rem;
		background: #1c1533;
		color: var(--texto);
	}
	dialog::backdrop {
		background: #050110cc;
	}

	/* En el teléfono y encima de un juego: o la lista, o la persona. */
	.dentro {
		width: 100%;
		height: 100dvh;
		margin: 0;
		border: 0;
		border-radius: 0;
		grid-template-columns: minmax(0, 1fr);
	}
	.dentro .lado {
		border: 0;
	}
	/* Ahí arriba está la equis que cierra el panel. */
	.dentro header {
		padding-right: 3.4rem;
	}
	.dentro .volver {
		display: grid;
	}
	.dentro:not(.abierta) .centro,
	.dentro.abierta .lado {
		display: none;
	}
	@media (max-width: 47rem) {
		.amigos:not(.dentro) {
			width: 100%;
			margin: 0;
			border: 0;
			border-radius: 0;
			grid-template-columns: minmax(0, 1fr);
			height: calc(100dvh - 3.9rem);
		}
		.lado {
			border: 0;
		}
		.volver {
			display: grid;
		}
		.amigos:not(.abierta) .centro,
		.abierta .lado {
			display: none;
		}
	}
</style>
