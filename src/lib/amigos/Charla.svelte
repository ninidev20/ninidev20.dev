<!-- Lo que se han mandado dos amigos, y con qué invitarlo a jugar. -->
<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { juegos } from '#lib/juegos.ts';
	import { abrirCharla, casa, charla, escribir, invitar, invitarA, unirme } from './casa.svelte.ts';
	import Encender from './Encender.svelte';
	import { DIAS_MENSAJES, type Amigo, type EstadoSala } from './comun.ts';
	import { SALAS } from './salas.ts';
	import { LARGO } from './texto.ts';

	let { amigo }: { amigo: Amigo } = $props();
	let escoge = $state(false);
	let texto = $state('');
	let mandando = $state(false);
	let enciende = $state(false);
	const mio = $derived(casa.todo?.yo?.chat ?? false);
	let caja = $state<HTMLElement>();
	const partida = $derived(casa.todo?.yo?.partida ?? null);
	const conSala = juegos.filter((j) => j.id in SALAS);
	const juego = (id: string) => juegos.find((j) => j.id === id);
	const DICE: Record<EstadoSala, string> = { abierta: 'La partida está abierta', llena: 'La partida se llenó', cerrada: 'Parece que ya cerró', vencida: 'Ya venció' };

	onMount(() => abrirCharla(amigo.usuario));
	// Lo último siempre a la vista.
	$effect(() => {
		void charla.mensajes?.at(-1)?.id;
		void tick().then(() => caja?.scrollTo(0, caja.scrollHeight));
	});
	async function mandar(e?: Event) {
		e?.preventDefault();
		if (mandando || !texto.trim()) return;
		mandando = true;
		if (await escribir(amigo.usuario, texto)) texto = '';
		mandando = false;
	}
	/** Entrar manda; con Mayúsculas, baja de renglón. En el teclado del teléfono baja siempre. */
	const tecla = (e: KeyboardEvent) => e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer: fine)').matches && void mandar(e);
	const hora = (t: number) => new Date(t).toLocaleTimeString('es-PA', { hour: 'numeric', minute: '2-digit' }).replace(/\s/g, '\u00a0');
	const dia = (t: number) => new Date(t).toLocaleDateString('es-PA', { weekday: 'long', day: 'numeric', month: 'long' });
</script>

<div class="charla">
	<div class="hilo" bind:this={caja} role="log" aria-label="Lo que se han mandado" aria-busy={!charla.mensajes}>
		{#if charla.mensajes && !charla.mensajes.length}
			<p class="nada">Todavía no se han mandado nada. ¿Juegan algo?</p>
		{/if}
		{#each charla.mensajes ?? [] as m, i (m.id)}
			{@const antes = charla.mensajes![i - 1]}
			{#if !antes || dia(antes.id) !== dia(m.id)}<p class="dia">{dia(m.id)}</p>{/if}
			{#if m.invita}
			{@const j = juego(m.invita.juego)}
			<article class={['invita', { mio: m.mio, vieja: !m.invita.estado || m.invita.estado === 'vencida' }]} style:--acento={j?.acento} style:--fondo-juego={j?.fondo}>
				{#if j}<img src={j.poster} alt="" width="640" height="360" loading="lazy" class={{ pixel: j.pixel }} />{/if}
				<div>
					<p><b>{m.mio ? `Invitaste a jugar ${j?.nombre}` : `Te invita a jugar ${j?.nombre}`}</b><small>{m.invita.estado ? DICE[m.invita.estado] : 'Hay una más nueva'} · {hora(m.id)}</small></p>
					{#if !m.mio && m.invita.estado && m.invita.estado !== 'vencida'}<button class="unirme" disabled={casa.ocupado} onclick={() => unirme(amigo.usuario, m.id)}>{m.invita.estado === 'abierta' ? 'Unirme' : 'Probar'}</button>{/if}
				</div>
			</article>
			{:else}
			<!-- Siempre texto: un enlace nunca se vuelve clic. -->
			<p class={['globo', { mio: m.mio, sigue: antes && !antes.invita && antes.mio === m.mio && m.id - antes.id < 300_000 }]}><span class="solo-lectores">{m.mio ? 'Tú' : `@${amigo.usuario}`}: </span>{m.texto}<small>{hora(m.id)}</small></p>
			{/if}
		{/each}
	</div>

	<div class="pie">
		{#if casa.falla}<p class="falla" role="alert">{casa.falla}</p>{/if}
		{#if escoge}
			<div class="juegos" role="group" aria-label="¿A qué juegan?">
				<p>¿A qué juegan? El juego se abre con una sala, y a @{amigo.usuario} le llega la entrada.</p>
				{#each conSala as j (j.id)}
					<button onclick={() => invitarA(amigo.usuario, j.id)}><img src={j.poster} alt="" width="640" height="360" class={{ pixel: j.pixel }} />{j.nombre}</button>
				{/each}
				<button class="mejor" onclick={() => (escoge = false)}>Mejor no</button>
			</div>
		{:else if enciende}
			<Encender cierra={() => { enciende = false; void abrirCharla(amigo.usuario); }} />
		{:else}
		{#if partida}
			<button class={['boton', { principal: !charla.chat }]} disabled={casa.ocupado} onclick={() => invitar(amigo.usuario)}>Invitar a mi partida de {juego(partida.juego)?.nombre}</button>
		{:else}
			<button class={['boton', { principal: !charla.chat }]} onclick={() => (escoge = true)}>Invitar a jugar</button>
		{/if}
		{#if charla.chat}
			<form onsubmit={mandar}>
				<label class="solo-lectores" for="escribe">Escríbele a @{amigo.usuario}</label>
				<textarea id="escribe" bind:value={texto} rows="1" maxlength={LARGO} placeholder="Escribe un mensaje" autocomplete="off" onkeydown={tecla}></textarea>
				<button class="mandar" aria-label="Mandar" disabled={mandando || !texto.trim()}><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 12l16-8-6 16-3-6z" /></svg></button>
			</form>
		{:else if charla.mensajes}
			{#if mio}<p class="nota">@{amigo.usuario} todavía no enciende el chat escrito.</p>
			{:else}<button class="boton" onclick={() => (enciende = true)}>Encender el chat escrito</button>{/if}
		{/if}
		{/if}
		<p class="nota">Lo que se mandan se borra solo a los {DIAS_MENSAJES} días.</p>
	</div>
</div>

<style>
	.charla {
		display: grid;
		grid-template-rows: minmax(0, 1fr) auto;
		min-height: 0;
	}
	.hilo {
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
		padding: 1rem 1.1rem;
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	.hilo > :global(:first-child) {
		margin-top: auto;
	}
	p {
		margin: 0;
	}
	.dia,
	.nada,
	.nota {
		color: var(--texto-tenue);
		font-size: 0.9rem;
		text-align: center;
	}
	.dia {
		padding-top: 0.6rem;
	}
	.dia::first-letter {
		text-transform: uppercase;
	}
	.nada {
		margin-block: auto;
	}
	.invita {
		align-self: flex-start;
		width: min(100%, 21rem);
		overflow: clip;
		border: 1px solid color-mix(in srgb, var(--acento) 55%, transparent);
		border-radius: 0.9rem 0.9rem 0.9rem 0.25rem;
		background: var(--fondo-juego);
	}
	.mio {
		align-self: flex-end;
		border-radius: 0.9rem 0.9rem 0.25rem 0.9rem;
	}
	.invita img {
		width: 100%;
		height: 7.5rem;
		object-fit: cover;
	}
	.pixel {
		image-rendering: pixelated;
	}
	.invita > div {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 0.7rem 0.9rem;
	}
	.invita b {
		display: block;
		line-height: 1.3;
	}
	small {
		color: #ffffffc9;
		font-size: 0.88rem;
	}
	.globo {
		align-self: flex-start;
		max-width: min(88%, 30rem);
		padding: 0.5rem 0.85rem;
		border-radius: 1rem 1rem 1rem 0.25rem;
		background: #2a2145;
		line-height: 1.4;
		overflow-wrap: anywhere;
		white-space: pre-wrap;
	}
	.globo.mio {
		align-self: flex-end;
		border-radius: 1rem 1rem 0.25rem 1rem;
		background: #6a3fd6;
	}
	.sigue {
		margin-top: -0.35rem;
	}
	.globo small {
		float: right;
		margin: 0.35rem 0 -0.15rem 0.8rem;
		font-size: 0.75rem;
	}
	form {
		display: flex;
		align-items: flex-end;
		gap: 0.5rem;
	}
	textarea {
		field-sizing: content;
		max-height: 7.5rem;
		resize: none;
	}
	.mandar {
		flex: none;
		display: grid;
		place-items: center;
		width: 3rem;
		height: 3rem;
		border: 0;
		border-radius: 50%;
		background: var(--violeta);
		color: #fff;
	}
	.mandar svg {
		fill: currentColor;
	}
	.vieja img {
		display: none;
	}
	.vieja {
		border-color: #3a3056;
		background: #1c1533;
	}
	button {
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	button:disabled {
		opacity: 0.6;
		cursor: default;
	}
	.unirme {
		flex: none;
		min-height: 2.75rem;
		padding: 0 1.2rem;
		border: 0;
		border-radius: 999px;
		background: var(--acento);
		color: #17101f;
	}
	.pie {
		display: grid;
		gap: 0.6rem;
		padding: 0.8rem 1.1rem calc(0.8rem + env(safe-area-inset-bottom));
		border-top: 1px solid #2c2446;
	}
	.falla {
		color: #ffb3c1;
	}
	.juegos {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(8.2rem, 1fr));
		gap: 0.6rem;
	}
	.juegos p {
		grid-column: 1 / -1;
		color: var(--texto-suave);
	}
	.juegos button {
		min-height: 2.75rem;
		padding: 0 0 0.45rem;
		overflow: clip;
		border: 1px solid #3a3056;
		border-radius: 0.7rem;
		background: #1c1533;
		color: var(--texto);
	}
	.juegos button:hover {
		border-color: var(--violeta-claro);
	}
	.juegos img {
		width: 100%;
		height: 4.2rem;
		margin-bottom: 0.4rem;
		object-fit: cover;
	}
	.juegos .mejor {
		padding: 0;
		font-weight: 500;
	}
</style>
