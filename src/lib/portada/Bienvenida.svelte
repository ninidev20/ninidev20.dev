<!--
	Bienvenida: la ilustración de Arais es lo primero de la página y lo único pesado de la primera
	carga. Nini va dentro del dibujo: aquí no se le pone otra encima.
-->
<script lang="ts">
	import { destinos } from '#lib/destinos.ts';
	import Lamina from './Lamina.svelte';
</script>

<section aria-labelledby="titulo">
	<Lamina
		imagen="cielo"
		foco="86% 50%"
		primera
		alt="Nini, un robot blanco de cresta morada con un anillo de luz, flota al atardecer frente a su creador, que está sentado de espaldas con una sudadera morada"
	>
		<p class="consola" aria-hidden="true">&gt; nini.wake()<span class="cursor"></span></p>
		<h1 id="titulo">Vamos al recreo.<br /><em>Y a crear cosas.</em></h1>
		<p class="entrada">Juegos de navegador y herramientas abiertas, hechos en Panamá.</p>
		<div class="botones">
			<a class="lleno" href="#destacado">Ver juegos <span aria-hidden="true">↓</span></a>
			<a class="borde" href={destinos.herramientas.href} rel="external">Explorar ESSIA</a>
		</div>
	</Lamina>
</section>

<style>
	/* Colores del kit: lila y cian. */
	.consola {
		margin: 0;
		color: #69faff;
		font: 500 1rem/1.4 var(--fuente-codigo);
	}

	.cursor {
		display: inline-block;
		width: 0.55ch;
		height: 1.05em;
		margin-left: 0.2ch;
		vertical-align: text-bottom;
		background: currentColor;
	}

	h1 {
		margin: 0.5rem 0 0;
		font-family: var(--fuente-titulo);
		font-size: clamp(2.35rem, 11vw, 3.4rem);
		font-weight: 700;
		line-height: 1.04;
		letter-spacing: -0.045em;
	}

	h1 em {
		color: #db94ff;
		font-style: normal;
	}

	.entrada {
		max-width: 34ch;
		margin: 0.85rem 0 0;
		font-size: clamp(1.05rem, 1.5vw, 1.3rem);
		line-height: 1.45;
	}

	.botones {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		margin-top: 1.35rem;
	}

	.botones a {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		min-height: 3.1rem;
		padding: 0.6rem 1.15rem;
		border: 2px solid transparent;
		border-radius: 0.7rem;
		font-weight: 700;
		text-decoration: none;
		text-shadow: none;
		white-space: nowrap;
	}

	.botones a:hover {
		filter: brightness(1.12);
	}

	.botones .lleno,
	.botones .lleno:hover {
		background: #db94ff;
		color: #14061c;
	}

	.botones .borde,
	.botones .borde:hover {
		border-color: #fff;
		background: #100b30a6;
		color: #fff;
	}

	@media (min-width: 62rem) {
		h1 {
			font-size: clamp(3.1rem, 4.8vw, 6.2rem);
		}

		.entrada {
			max-width: 30ch;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.cursor {
			animation: parpadea 1s steps(2) 4;
		}
	}

	@keyframes parpadea {
		50% {
			opacity: 0;
		}
	}
</style>
