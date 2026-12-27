<!--
	Quién es Nini: la mascota y la persona detrás, con la ilustración de Arais (kit del 2026-12-27).
	El texto sale de lo ya publicado en /acerca; si cambia allá, cambia aquí.
	Desde 78rem el texto va sobre el lado oscuro del dibujo; en pantallas chicas el dibujo
	va arriba, encuadrado en los dos personajes, y el texto debajo. No lleva a la Nini animada: ya está
	dentro de la ilustración.
-->
<script lang="ts">
	import { destinos } from '#lib/destinos.ts';
</script>

<section class="capitulo quien" id="quien-es" aria-labelledby="quien-titulo">
	<picture class="arte">
		<source
			media="(min-width: 48rem)"
			srcset="/anime/nini-y-creador-1400.webp 1400w, /anime/nini-y-creador-2030.webp 2030w"
			sizes="100vw"
			width="2030"
			height="775"
		/>
		<img
			src="/anime/nini-y-creador-movil.webp"
			alt="Nini, un robot blanco de cresta morada con un anillo de luz, flota al atardecer frente a su creador, que la mira de espaldas con una sudadera morada"
			width="860"
			height="689"
			loading="lazy"
			decoding="async"
		/>
	</picture>
	<div class="dentro">
		<div class="texto">
			<p class="consola" aria-hidden="true">&gt; whoami</p>
			<h2 id="quien-titulo">¿Quién es <em>Nini?</em></h2>
			<h3>Nini es la mascota</h3>
			<p>El robotito morado que se despierta cuando entras. Es la cara de todo lo que hacemos aquí.</p>
			<h3>Y yo soy NiniDev20</h3>
			<p>
				Hago estos juegos y herramientas desde Panamá. Creé este lugar porque quería una comunidad con
				la que hablar de lo que de verdad me emociona: lo último en IA, el agente que armé anoche, la
				librería que me ahorró horas.
			</p>
			<p class="creo">
				Creo en un futuro donde todo el software es abierto y nadie se queda fuera por tener una
				computadora lenta.
			</p>
			<a class="historia" href={destinos.acerca.href}
				>Conoce mi historia <span aria-hidden="true">→</span></a
			>
		</div>
	</div>
</section>

<style>
	/* Los colores del kit de Arais: noche, lila y cian. */
	section.quien.capitulo {
		--acento: #db94ff;
		--noche-anime: #0c0b24;
		position: relative;
		isolation: isolate;
		padding: 0 0 clamp(2.5rem, 7vw, 3.5rem);
		background: linear-gradient(var(--noche-anime) 80%, var(--base));
		overflow: clip;
	}

	.arte {
		display: block;
		position: relative;
	}

	.arte img {
		width: 100%;
		aspect-ratio: 860 / 689;
		max-height: 34rem;
		object-fit: cover;
	}

	/* El dibujo nace de la oscuridad de arriba y se funde con el texto de abajo. */
	.arte::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(var(--base), transparent 9%, transparent 66%, var(--noche-anime));
	}

	/* Encima del dibujo. */
	.dentro {
		position: relative;
		width: var(--ancho);
		margin-inline: auto;
	}

	.texto {
		max-width: 34rem;
		margin-top: -1rem;
	}

	.consola {
		margin: 0 0 0.6rem;
		color: #69faff;
	}

	h3 {
		margin: 1.4rem 0 0.3rem;
		font-family: var(--fuente-titulo);
		font-size: 1.3rem;
		line-height: 1.2;
		letter-spacing: -0.02em;
	}

	.texto > p:not(.consola) {
		margin: 0;
		color: #ece6f7;
		line-height: 1.6;
	}

	.texto > .creo:not(.consola) {
		margin-top: 0.9rem;
	}

	.historia {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 3.1rem;
		margin-top: 1.6rem;
		padding: 0.6rem 1.35rem;
		border-radius: 0.6rem;
		background: var(--acento);
		color: #14061c;
		font-weight: 700;
		text-decoration: none;
	}

	.historia:hover {
		filter: brightness(1.08);
		color: #14061c;
	}

	@media (min-width: 48rem) {
		.arte img {
			height: 30rem;
			max-height: none;
			aspect-ratio: auto;
			object-position: 86% 50%;
		}
	}

	@media (min-width: 78rem) {
		section.quien.capitulo {
			display: grid;
			align-items: center;
			min-height: max(38vw, 40rem);
			padding: clamp(4rem, 7vw, 6rem) 0;
		}

		.arte {
			position: absolute;
			inset: 0;
		}

		.arte img {
			height: 100%;
		}

		.arte::after {
			background:
				linear-gradient(var(--base), transparent 14%, transparent 88%, var(--base)),
				linear-gradient(90deg, #0c0b24f2 22%, #0c0b24b8 42%, transparent 64%);
		}

		.texto {
			max-width: 30rem;
			margin: 0;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		@supports (animation-timeline: view()) {
			.arte img {
				animation: deriva linear both;
				animation-timeline: view();
			}
		}
	}

	@keyframes deriva {
		from {
			transform: scale(1.06) translateY(-1.5%);
		}
		to {
			transform: scale(1.06) translateY(1.5%);
		}
	}
</style>
