<!--
	Lámina de demostración de un capítulo: cuadro punteado con rótulos en monoespaciada.
	Es decorativa: el texto del capítulo ya dice lo mismo.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { alEntrar, type Gesto } from './movimiento';

	let {
		rotulo,
		pie,
		gesto,
		fondo,
		children
	}: { rotulo: string; pie: string; gesto: Gesto; fondo: string; children: Snippet } = $props();
</script>

<div class="lamina" aria-hidden="true" style="--fondo-lamina: {fondo}" {@attach alEntrar(gesto)}>
	<span class="rotulo">{rotulo}</span>
	{@render children()}
	<span class="rotulo abajo">{pie}</span>
</div>

<style>
	.lamina {
		position: relative;
		aspect-ratio: 5 / 3.4;
		display: grid;
		place-items: center;
		overflow: hidden;
		border: 1px solid #ffffff2d;
		border-radius: 1rem;
		background-color: var(--fondo-lamina);
		background-image: radial-gradient(#ffffff23 1px, transparent 1px);
		background-size: 18px 18px;
	}

	.lamina :global(svg) {
		width: 100%;
		height: auto;
		overflow: visible;
	}

	.rotulo {
		position: absolute;
		top: 0.9rem;
		left: 0.9rem;
		color: #bfbbcb;
		font: 600 0.69rem/1.45 var(--fuente-codigo);
		letter-spacing: 0.1em;
	}

	.abajo {
		top: auto;
		bottom: 0.9rem;
	}

	@media (max-width: 42.5rem) {
		.lamina {
			min-height: 11rem;
		}

		.lamina :global(svg) {
			width: 93%;
		}

		.rotulo {
			font-size: 0.6rem;
		}
	}
</style>
