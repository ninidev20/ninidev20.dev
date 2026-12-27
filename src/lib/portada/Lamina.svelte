<!--
	Una ilustración de Arais a todo lo ancho con texto encima (kit del 2026-12-27). En pantallas
	chicas el dibujo va arriba, con un encuadre propio, y el texto debajo. Cada una tiene en
	static/anime/ sus dos anchos y su «-movil», en AVIF con WebP de respaldo. Son recortes y tamaños
	del original: el arte no se toca. `primera` es solo para la bienvenida: lo demás va en diferido.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		imagen: 'cielo' | 'taller' | 'fogata';
		alt: string;
		/** Qué parte del dibujo se conserva cuando no cabe entero. */
		foco?: string;
		primera?: boolean;
		children: Snippet;
	}
	let { imagen, alt, foco = '50% 50%', primera = false, children }: Props = $props();

	const TAMANOS = { cielo: [2030, 775, 689], taller: [1672, 941, 688], fogata: [1983, 793, 687] };
	const [ancho, alto, altoMovil] = $derived(TAMANOS[imagen]);
	const anchas = (f: string) => `/anime/${imagen}-1400.${f} 1400w, /anime/${imagen}-${ancho}.${f} ${ancho}w`;
</script>

<div class="lamina" class:primera style:--foco-dibujo={foco}>
	<picture class="arte">
		<source media="(min-width: 48rem)" type="image/avif" srcset={anchas('avif')} sizes="100vw" width={ancho} height={alto} />
		<source media="(min-width: 48rem)" type="image/webp" srcset={anchas('webp')} sizes="100vw" width={ancho} height={alto} />
		<source type="image/avif" srcset="/anime/{imagen}-movil.avif" />
		<img
			src="/anime/{imagen}-movil.webp"
			{alt}
			width="860"
			height={altoMovil}
			loading={primera ? 'eager' : 'lazy'}
			fetchpriority={primera ? 'high' : undefined}
			decoding="async"
		/>
	</picture>
	<div class="encima">{@render children()}</div>
</div>

<style>
	.lamina {
		--noche-anime: #0c0b24;
		position: relative;
		padding-bottom: 2.5rem;
		background: linear-gradient(var(--fondo-lamina, #120e1c), var(--noche-anime) 30%, var(--noche-anime) 70%, var(--fondo-lamina, #120e1c));
		overflow: clip;
	}

	/* Al salir, el dibujo se aleja y crece: el recorte evita que asome por debajo del fundido. */
	.arte {
		display: block;
		position: relative;
		overflow: clip;
	}

	.arte img {
		width: 100%;
		aspect-ratio: 5 / 4;
		object-fit: cover;
	}

	/* El dibujo se funde con lo que tiene arriba y con el texto de abajo. Se pasa 1 px para que no quede un hilo en el borde. */
	.arte::after {
		content: '';
		position: absolute;
		inset: -1px;
		background: linear-gradient(var(--fondo-lamina, #120e1c), transparent 10%, transparent 64%, var(--noche-anime));
	}

	.primera .arte::after {
		background: linear-gradient(transparent 62%, var(--noche-anime));
	}

	.encima {
		position: relative;
		width: var(--ancho);
		margin: -1.25rem auto 0;
		text-shadow: 0 2px 8px #08041b;
	}

	@media (min-width: 48rem) {
		.arte img {
			height: 27rem;
			aspect-ratio: auto;
			object-position: var(--foco-dibujo);
		}
	}

	/* Con espacio, el texto va sobre el lado oscuro del dibujo. */
	@media (min-width: 62rem) {
		.lamina {
			display: grid;
			align-items: center;
			min-height: clamp(33rem, 38vw, 56rem);
			padding: 3rem 0;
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
				linear-gradient(var(--fondo-lamina, #120e1c), transparent 14%, transparent 86%, var(--fondo-lamina, #120e1c)),
				linear-gradient(90deg, #070524fa, #0a0322d9 34%, transparent 74%);
		}

		.primera .arte::after {
			background:
				linear-gradient(transparent 86%, var(--fondo-lamina, #120e1c)),
				linear-gradient(90deg, #09041ecc, #09041e8c 32%, transparent 58%);
		}

		.encima {
			margin-top: 0;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		@supports (animation-timeline: view()) {
			.arte img {
				animation: aleja linear both;
				animation-timeline: view();
				animation-range: exit 0% exit 100%;
			}
		}
	}

	@keyframes aleja {
		to {
			transform: translateY(8%) scale(1.16);
		}
	}
</style>
