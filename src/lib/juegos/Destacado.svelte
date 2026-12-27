<!--
	Bienvenida: el juego destacado se juega solo detrás del título y Nini despierta frente a él.
	Cambiar el destacado es mover un juego al primer lugar de src/lib/juegos.ts.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { destinos } from '#lib/destinos.ts';
	import { accionDe, type Juego } from '#lib/juegos.ts';
	import Estado from './Estado.svelte';
	import Ventana from './Ventana.svelte';

	let { juego, nini }: { juego: Juego; nini: Snippet } = $props();
	const accion = $derived(accionDe(juego));
</script>

<section class="heroe" aria-labelledby="titulo" style:--acento-juego={juego.acento} style:--fondo={juego.fondo}>
	<div class="mundo"><Ventana {juego} primera /></div>
	<div class="velo" aria-hidden="true"></div>
	<div class="dentro">
		<h1 id="titulo">Entra a mundos.<br /><em>Crea cosas.</em></h1>
		<p class="entrada">Juegos de navegador y herramientas abiertas, hechos en Panamá.</p>
		<div class="ficha">
			<p class="linea"><Estado estado={juego.estado} /> <span>{juego.genero}</span></p>
			<h2>{juego.nombre}</h2>
			<p>{juego.frase} {juego.resumen}</p>
			<div class="acciones">
				<a class="boton" href={accion.href} rel={accion.externo ? 'external noopener' : undefined}
					>{accion.texto}<span class="solo-lectores"> de {juego.nombre}</span></a
				>
				<a class="segundo" href={destinos.juegos.href}>Ver todos los juegos <span aria-hidden="true">→</span></a>
			</div>
		</div>
	</div>
	{@render nini()}
</section>

<style>
	.heroe {
		position: relative;
		/* Nini se asoma por encima de la sección que sigue. */
		z-index: 1;
		isolation: isolate;
		display: grid;
		align-items: end;
		min-height: min(50rem, calc(100svh - 4.5rem));
		background: var(--fondo);
	}

	.mundo {
		position: absolute;
		inset: 0;
		z-index: -2;
		--foco: 70% 50%;
	}

	/* El texto se lee sobre el color del juego; a la derecha el mundo queda limpio. */
	.velo {
		position: absolute;
		inset: 0;
		z-index: -1;
		background:
			linear-gradient(0deg, var(--base) 0%, transparent 22%),
			linear-gradient(90deg, var(--fondo) 0%, color-mix(in srgb, var(--fondo) 88%, transparent) 34%, transparent 66%);
		pointer-events: none;
	}

	.dentro {
		width: var(--ancho);
		margin-inline: auto;
		padding: clamp(2rem, 6vh, 4rem) 0 clamp(3.5rem, 9vh, 6rem);
	}

	h1 {
		margin: 0;
		font-family: var(--fuente-titulo);
		font-size: clamp(2.6rem, 6.2vw, 5.4rem);
		font-weight: 700;
		line-height: 1.02;
		letter-spacing: -0.045em;
	}

	h1 em {
		display: inline-block;
		color: var(--acento);
		font-style: normal;
	}

	.entrada {
		max-width: 34ch;
		margin: 1rem 0 0;
		font-size: clamp(1.05rem, 2vw, 1.2rem);
	}

	.ficha {
		max-width: 27rem;
		margin-top: clamp(1.75rem, 5vh, 3rem);
	}

	.linea {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem 0.75rem;
		font-size: 0.92rem;
	}

	h2 {
		margin: 0.55rem 0 0.3rem;
		color: var(--acento-juego);
		font-family: var(--fuente-titulo);
		font-size: clamp(2rem, 4vw, 2.8rem);
		line-height: 1.05;
		letter-spacing: -0.03em;
	}

	p {
		margin: 0;
		line-height: 1.55;
	}

	.acciones {
		margin-top: 1.25rem;
	}

	.acciones > .boton {
		min-height: 3.1rem;
		padding: 0.6rem 1.35rem;
		border: 0;
		border-radius: 0.6rem;
		background: var(--acento-juego);
		color: #1c1326;
		font-weight: 700;
	}

	.acciones > .boton:hover {
		text-decoration: none;
		filter: brightness(1.08);
		color: #1c1326;
	}

	.heroe :focus-visible {
		outline-color: #fff;
	}

	@media (max-width: 64rem) {
		.velo {
			background:
				linear-gradient(0deg, var(--base) 0%, transparent 22%),
				linear-gradient(90deg, var(--fondo) 0%, color-mix(in srgb, var(--fondo) 90%, transparent) 55%, transparent 96%);
		}
	}

	@media (max-width: 42.5rem) {
		/* En el teléfono el mundo va arriba y el texto debajo, sin tapar la acción. */
		.heroe {
			display: block;
			min-height: 0;
		}
		.mundo {
			position: relative;
			aspect-ratio: 5 / 4;
			z-index: auto;
		}
		.velo {
			inset: 0 0 auto;
			aspect-ratio: 5 / 4;
			z-index: 0;
			background: linear-gradient(0deg, var(--fondo) 0%, transparent 30%);
		}
		.dentro {
			position: relative;
			padding: 0.5rem 0 2.25rem;
		}
		.heroe {
			background: linear-gradient(180deg, var(--fondo) 55%, var(--base));
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		h1 em {
			animation: acento 620ms var(--curva-nini) both;
		}
	}

	@keyframes acento {
		from {
			opacity: 0.85;
			transform: translateY(7px);
		}
	}
</style>
