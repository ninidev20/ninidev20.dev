<script lang="ts">
	import { discord, redes, repo } from '#lib/sitio.ts';
</script>

<svelte:head>
	<title>NiniDev20 · Laboratorio open source</title>
	<meta
		name="description"
		content="NiniDev20 es la comunidad open source de Ricardo Sanjur: un laboratorio para experimentar, construir y compartir. La web está en obra; el Discord ya está abierto."
	/>
</svelte:head>

<main class="obra">
	<div class="nini">
		<img
			src="/brand/nini-480.webp"
			srcset="/brand/nini-480.webp 480w, /brand/nini-960.webp 960w"
			sizes="(min-width: 900px) 420px, 72vw"
			width="480"
			height="480"
			alt="Nini, la mascota robótica morada de NiniDev20, sonriendo"
			fetchpriority="high"
		/>
	</div>

	<div class="texto">
		<p class="consola" aria-hidden="true"><span>&gt;</span> nini.wake()</p>
		<h1>Un laboratorio open source para experimentar, construir y compartir.</h1>
		<p class="intro">
			Soy Ricardo Sanjur, <strong>NiniDev20</strong>. Esta web está en obra, pero la comunidad ya está
			abierta: ven a crear con nosotros.
		</p>

		<div class="acciones">
			<a class="boton principal" href={discord} rel="noopener">Únete al Discord</a>
			<a class="boton" href={repo} rel="noopener">Mira cómo se construye</a>
		</div>
	</div>
</main>

<footer>
	<h2 class="solo-lectores">Redes de NiniDev20</h2>
	<ul>
		{#each redes as red (red.nombre)}
			<li><a href={red.url} rel="me noopener">{red.nombre}</a></li>
		{/each}
	</ul>
</footer>

<style>
	.obra {
		min-height: calc(100dvh - 5rem);
		max-width: 72rem;
		margin: 0 auto;
		padding: clamp(2rem, 6vw, 4rem) clamp(1.25rem, 5vw, 3rem);
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: clamp(1.5rem, 5vw, 4rem);
	}

	.nini {
		flex: 0 1 26rem;
		position: relative;
		max-width: 72vw;
	}

	.nini::before {
		content: '';
		position: absolute;
		inset: -12%;
		border-radius: 50%;
		background: radial-gradient(circle, rgb(139 92 246 / 0.35), rgb(139 92 246 / 0) 65%);
		z-index: -1;
	}

	.nini img {
		border-radius: 50%;
	}

	@media (prefers-reduced-motion: no-preference) {
		.nini img {
			animation: flotar 6s ease-in-out infinite;
		}
	}

	@keyframes flotar {
		50% {
			transform: translateY(-10px);
		}
	}

	.texto {
		flex: 1 1 22rem;
		max-width: 38rem;
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.consola {
		margin: 0;
		font-family: var(--fuente-codigo);
		color: var(--violeta-claro);
		font-size: 1rem;
	}

	.consola span {
		color: var(--texto-tenue);
	}

	h1 {
		margin: 0;
		font-family: var(--fuente-titulo);
		font-size: clamp(1.9rem, 6.5vw, 3.4rem);
		line-height: 1.08;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}

	.intro {
		margin: 0;
		color: var(--texto-suave);
		font-size: clamp(1.05rem, 2.6vw, 1.25rem);
	}

	.acciones {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin-top: 0.5rem;
	}

	.boton {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 3rem;
		padding: 0.75rem 1.4rem;
		border-radius: 999px;
		border: 1px solid var(--borde);
		background: var(--superficie);
		color: var(--texto);
		font-weight: 600;
		text-decoration: none;
	}

	.boton:hover {
		border-color: var(--violeta-claro);
		color: var(--texto);
	}

	.boton.principal {
		background: var(--violeta);
		border-color: var(--violeta);
	}

	.boton.principal:hover {
		background: #7c4ef0;
	}

	footer {
		padding: 1.5rem clamp(1.25rem, 5vw, 3rem) 2rem;
		border-top: 1px solid var(--borde);
	}

	footer ul {
		list-style: none;
		margin: 0 auto;
		padding: 0;
		max-width: 72rem;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.5rem 1.25rem;
	}

	footer a {
		display: inline-block;
		padding: 0.5rem 0.25rem;
		color: var(--texto-tenue);
		text-decoration: none;
	}

	footer a:hover {
		color: var(--texto);
	}
</style>
