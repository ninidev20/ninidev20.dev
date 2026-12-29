<script lang="ts">
	import { onMount } from 'svelte';
	import Seo from '#lib/Seo.svelte';
	import { DIAS_MENSAJES, DIAS_REPORTE } from '#lib/amigos/comun.ts';
	import { MINIMO, SALIDA } from '#lib/numeros/comun.ts';
	import { correo } from '#lib/sitio.ts';

	let listo = $state(false);
	let contar = $state(true);
	/** El navegador ya pide que no lo sigan: no se cuenta, escoja lo que escoja aquí. */
	let pide = $state(false);
	let falla = $state('');

	onMount(() => {
		const n = navigator as { globalPrivacyControl?: boolean; doNotTrack?: string | null };
		pide = n.globalPrivacyControl === true || n.doNotTrack === '1';
		try {
			contar = !localStorage.getItem(SALIDA);
		} catch {
			// Sin almacenamiento no hay decisión guardada.
		}
		listo = true;
	});
	function escoger(si: boolean) {
		falla = '';
		try {
			if (si) localStorage.removeItem(SALIDA);
			else localStorage.setItem(SALIDA, '1');
			contar = si;
		} catch {
			falla = 'Tu navegador no nos deja recordar tu decisión. Revisa si tiene bloqueado el almacenamiento del sitio.';
		}
	}
</script>

<Seo titulo="Privacidad · NiniDev20" descripcion="Qué contamos cuando juegas en ninidev20.dev, qué no guardamos y cómo salirte." />

<main class="pagina">
	<h1>Privacidad</h1>
	<p class="entrada">Contamos cuánta gente juega cada juego, sin saber quién eres. No hay anuncios ni rastreo, y puedes salirte aquí mismo.</p>

	<section class="caja" aria-labelledby="contarme">
		<h2 id="contarme">¿Te contamos en este navegador?</h2>
		<div class="opciones" role="group" aria-labelledby="contarme">
			<button class="boton" aria-pressed={listo && contar && !pide} disabled={!listo || pide} onclick={() => escoger(true)}>Contarme</button>
			<button class="boton" aria-pressed={listo && (!contar || pide)} disabled={!listo || pide} onclick={() => escoger(false)}>No contarme</button>
		</div>
		<p role="status">
			{#if falla}{falla}
			{:else if pide}Tu navegador pide que no lo sigan, así que no te contamos.
			{:else if contar}Vale para todos los juegos de ninidev20.dev en este navegador.
			{:else}Listo: ningún juego de ninidev20.dev te cuenta en este navegador.{/if}
		</p>
		<noscript><p>Sin JavaScript no se cuenta nada.</p></noscript>
	</section>

	<h2>Qué contamos</h2>
	<p>Mientras juegas, el juego manda un aviso cada cinco minutos. Dice tres cosas: qué juego es, si es tu primera vez del día en ese juego y cuántas partidas empezaste.</p>
	<p>Con eso sumamos totales por día: personas y partidas de cada juego. Quién juega ahora sale de contar los avisos de los últimos cinco minutos, que se borran solos al reusar su lugar.</p>
	<p>En la página de cada juego se ve el total de partidas o, desde {MINIMO} personas a la vez, cuántas están jugando.</p>

	<h2>Qué no guardamos</h2>
	<p>Ni tu dirección IP, ni tu país, ni un número que te identifique. El aviso sale sin galletas y sin tu cuenta, aunque hayas entrado. No sabemos qué juegos juega una misma persona.</p>
	<p>Para no contarte dos veces, tu navegador recuerda a qué hora mandó su último aviso en cada juego. Eso se queda en tu equipo.</p>
	<p>Cloudflare entrega la página y, como cualquier servidor, recibe tu dirección IP. También la usa por un momento para frenar a quien mande avisos o likes sin parar.</p>

	<h2>Likes y favoritos</h2>
	<p>Sin cuenta, tus favoritos se quedan en tu navegador y no nos llegan. Un like sí llega: para que cuente una sola vez y lo puedas quitar, tu navegador escoge una marca al azar y nosotros guardamos una huella de esa marca, distinta para cada juego. Con ella no se sabe quién eres ni que dos likes son del mismo aparato. Al quitar el like, la huella se borra.</p>
	<p>Con cuenta, tus likes y favoritos se guardan en ella para que los veas en cualquier aparato, y se borran con ella. Los demás solo ven el total de likes de cada juego. «No contarme» no toca los likes: esos los das tú.</p>

	<h2>Tus amigos</h2>
	<p>La lista de <a href="/amigos">amigos</a> es opcional. Guarda tu usuario, quiénes son tus amigos, las solicitudes, a quién silenciaste o bloqueaste, lo que se mandan (invitaciones y mensajes, que se borran solos a los {DIAS_MENSAJES} días), y si estás conectado y en qué juego mientras lo estás. Tus amigos ven tu usuario y, si no escoges aparecer desconectado, si estás y a qué juegas. Nadie ve tu correo ni el apodo de tu cuenta, y no hay dónde buscar gente: hay que saber el usuario o tener el enlace.</p>
	<p>El chat escrito viene apagado y es solo entre amigos que lo encendieron los dos. Para encenderlo preguntamos el mes y el año en que naciste; la cuenta se saca en tu navegador, y la fecha ni nos llega ni se guarda. No leemos los mensajes, y los guardamos sin cifrar de punta a punta: solo se ven si alguien los reporta.</p>
	<p>Si reportas a alguien, guardamos lo que nos cuentas y lo último que se escribieron hasta {DIAS_REPORTE} días para poder revisarlo, aunque se borre alguna de las dos cuentas. Lo lee solo quien lleva NiniDev20.</p>

	<h2>Si tienes una cuenta</h2>
	<p>Lo que guarda está en <a href="/cuenta">tu cuenta</a>, en «Qué guardamos», y desde ahí la puedes borrar. Noctara tiene además <a href="/noctara/privacidad" rel="external">su propia página</a>, porque cuenta hasta qué ola llega la gente.</p>

	<p>¿Dudas? Escribe a <a href="mailto:{correo}">{correo}</a>.</p>
</main>

<style>
	.caja {
		margin: 2rem 0;
		padding: 1.25rem;
		border-radius: 1rem;
		background: var(--superficie);
	}
	.caja h2 {
		margin-top: 0;
	}
	.caja p {
		margin: 1rem 0 0;
	}
	.opciones {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
	}
	button {
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
	button[aria-pressed='true'] {
		background: var(--violeta);
		border-color: var(--violeta);
	}
	button:disabled {
		cursor: default;
	}
</style>
