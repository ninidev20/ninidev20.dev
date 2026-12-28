<script lang="ts">
	import Seo from '#lib/Seo.svelte';
	import { correo, discord, redes } from '#lib/sitio.ts';
</script>

<Seo titulo="Acerca de · NiniDev20" descripcion="Soy Ricardo Sanjur, NiniDev20. Por qué creé esta comunidad open source y en qué futuro creo." />

<main class="pagina">
	<p class="consola" aria-hidden="true">&gt; whoami</p>
	<h1>Hola, soy Ricardo Sanjur. En internet, NiniDev20.</h1>

	<p class="entrada">
		Creé NiniDev20 porque quería una comunidad con la que hablar de lo que de verdad me emociona: lo
		último en IA, el agente que armé anoche, la librería que me ahorró horas de trabajo. Cosas que no
		siempre puedes contar en la mesa sin que te miren raro.
	</p>
	<p>
		Creo en un futuro donde todo el software es abierto. Donde lo que se paga es el servicio y la
		infraestructura, no el programa. Donde nadie se queda fuera por no tener dinero o por tener una
		computadora lenta, porque tiene a una comunidad al lado que le ayuda a crear.
	</p>
	<p>
		Aquí construimos herramientas libres y fáciles de usar, aprendemos programando y compartimos lo
		que sabemos. Sin certificados de por medio: lo que importa es saber hacerlo. Y también nos
		divertimos: retos de programación, directos, noticias y chistes que solo entiende otro dev.
	</p>
	<p>
		No importa si llevas años programando o si escribiste tu primera línea ayer. Si te gusta crear,
		este es tu lugar.
	</p>
	<p><strong>Ven al Discord. Construyamos esto juntos.</strong></p>

	<p><a class="boton principal" href={discord} rel="noopener">Únete al Discord</a></p>

	<p>¿Dudas con un juego, una compra o un reembolso? Escríbeme a <a href="mailto:{correo}">{correo}</a>.</p>

	<h2>Encuéntrame en</h2>
	<ul class="redes">
		{#each redes as red (red.nombre)}
			<li><a href={red.url} rel="me noopener">{red.nombre}</a></li>
		{/each}
	</ul>
</main>

<style>
	.redes {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr));
		gap: 0.5rem;
	}

	.redes a {
		display: flex;
		align-items: center;
		min-height: 2.75rem;
		padding: 0 1rem;
		background: var(--superficie);
		border: 1px solid var(--borde);
		border-radius: 0.75rem;
		color: var(--texto);
		text-decoration: none;
	}

	.redes a:hover {
		border-color: var(--violeta-claro);
	}
</style>
