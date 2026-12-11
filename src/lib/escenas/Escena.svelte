<!--
	Una escena de la película de Inicio (spec, sección 6). Ver docs/escenas.md.

	Declara la línea de tiempo `--escena`, que avanza mientras la escena cruza la
	pantalla. Las animaciones atadas al scroll de sus hijos la usan con
	`animation-timeline: --escena` dentro de `@supports (animation-timeline: view())`.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import './revelar.css';

	interface Props extends HTMLAttributes<HTMLElement> {
		/** id de la sección, para enlazarla (`/#despertar`). */
		id: string;
		/** id del encabezado que nombra la escena. */
		titulo: string;
		children: Snippet;
	}

	let { id, titulo, children, class: clase = '', ...resto }: Props = $props();
</script>

<section {id} aria-labelledby={titulo} class={['escena', clase]} {...resto}>
	{@render children()}
</section>

<style>
	.escena {
		position: relative;
		min-height: 100svh;
		display: grid;
		align-items: center;
		/* Lo decorativo puede salirse de la escena por los lados sin crear scroll horizontal. */
		overflow-x: clip;
	}

	@supports (animation-timeline: view()) {
		.escena {
			view-timeline: --escena block;
		}
	}
</style>
