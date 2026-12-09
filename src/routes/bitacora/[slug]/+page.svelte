<script lang="ts">
	import Seo from '#lib/Seo.svelte';
	import { fechaLarga } from '#lib/bitacora.ts';
	import { discord } from '#lib/sitio.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const e = $derived(data.entrada);
</script>

<Seo titulo="{e.titulo} · Bitácora de NiniDev20" descripcion={e.resumen} />

<main class="pagina">
	<p class="volver"><a href="/bitacora">← Bitácora</a></p>
	<article>
		<time datetime={e.fecha}>{fechaLarga(e.fecha)}</time>
		<h1>{e.titulo}</h1>
		<div class="prosa">
			<!-- HTML generado en el build desde Markdown del propio repo -->
			{@html e.html}
		</div>
	</article>
	<p class="cierre">¿Quieres comentarlo? <a href={discord} rel="noopener">Hablemos en el Discord</a>.</p>
</main>

<style>
	.volver {
		margin: 0 0 1rem;
	}

	.volver a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		text-decoration: none;
	}

	time {
		font-family: var(--fuente-codigo);
		font-size: 0.85rem;
		color: var(--texto-tenue);
	}

	h1 {
		margin-top: 0.5rem !important;
	}

	.prosa :global(p),
	.prosa :global(li) {
		color: var(--texto-suave);
	}

	.prosa :global(ul) {
		padding-left: 1.25rem;
		margin: 0 0 1.1rem;
		display: grid;
		gap: 0.5rem;
	}

	.prosa :global(strong) {
		color: var(--texto);
	}

	.prosa :global(code) {
		font-family: var(--fuente-codigo);
		font-size: 0.92em;
		color: var(--lila);
	}

	.cierre {
		margin-top: 2.5rem !important;
		padding-top: 1.25rem;
		border-top: 1px solid var(--borde);
	}
</style>
