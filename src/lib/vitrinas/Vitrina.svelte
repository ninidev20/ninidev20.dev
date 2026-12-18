<script lang="ts">
	// Marco de una demo viva. El póster va en el HTML del prerender (primer render inmediato) y la
	// demo se baja en segundo plano cuando la sección se acerca, después de que la página terminó de
	// cargar. Al salir de la pantalla la demo se pausa. Sin JS, con movimiento reducido o sin
	// WebGL 2 (si la demo lo necesita), se queda el póster.
	import type { Snippet } from 'svelte';
	import { despertarVitrina } from './despertar.ts';
	import type { Vitrina } from './tipos.ts';

	let {
		cargar,
		etiqueta,
		necesita3d = false,
		proporcion = '16 / 10',
		clase = '',
		desborde = false,
		poster
	}: {
		cargar: () => Promise<Vitrina>;
		/** Qué muestra la demo, para lectores de pantalla. */
		etiqueta: string;
		necesita3d?: boolean;
		proporcion?: string;
		clase?: string;
		/** La demo se dibuja más grande que el marco: lo que vuela puede salirse de él. */
		desborde?: boolean;
		poster: Snippet;
	} = $props();

	let viva = $state(false);

	function despertar(marco: HTMLElement) {
		const lienzo = marco.querySelector<HTMLElement>('[data-lienzo]')!;
		return despertarVitrina(marco, lienzo, { cargar, necesita3d, alCambiar: (v) => (viva = v) });
	}
</script>

<figure class="vitrina {clase}" class:viva class:desborde style:aspect-ratio={proporcion || undefined} aria-label={etiqueta} {@attach despertar}>
	<div class="poster" aria-hidden={viva}>{@render poster()}</div>
	<div class="lienzo" data-lienzo aria-hidden="true"></div>
</figure>

<style>
	.vitrina {
		position: relative;
		margin: 0;
		overflow: hidden;
		border-radius: 1.1rem;
		isolation: isolate;
	}
	.poster,
	.lienzo {
		position: absolute;
		inset: 0;
	}
	.poster {
		overflow: hidden;
		border-radius: inherit;
		transition: opacity 600ms ease;
	}
	/* El lienzo sobresale del marco por arriba y por abajo, sin tapar los clics de la página. */
	.desborde {
		overflow: visible;
	}
	.desborde .lienzo {
		inset: -18% -6%;
		z-index: 2;
		pointer-events: none;
		/* Los bordes del lienzo se desvanecen: lo que sale del marco nunca se ve cortado. */
		-webkit-mask-image: linear-gradient(transparent, #000 13%, #000 87%, transparent),
			linear-gradient(90deg, transparent, #000 5%, #000 95%, transparent);
		-webkit-mask-composite: source-in;
		mask-image: linear-gradient(transparent, #000 13%, #000 87%, transparent),
			linear-gradient(90deg, transparent, #000 5%, #000 95%, transparent);
		mask-composite: intersect;
	}
	.poster > :global(*) {
		width: 100%;
		height: 100%;
	}
	.lienzo {
		opacity: 0;
		transition: opacity 600ms ease;
	}
	.lienzo :global(canvas) {
		display: block;
		width: 100%;
		height: 100%;
	}
	.viva .lienzo {
		opacity: 1;
	}
	.viva .poster {
		opacity: 0;
	}
</style>
