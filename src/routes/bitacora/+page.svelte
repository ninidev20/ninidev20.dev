<script lang="ts">
	import Seo from '#lib/Seo.svelte';
	import { entradas, fechaLarga } from '#lib/bitacora.ts';
</script>

<Seo
	titulo="Bitácora · NiniDev20"
	descripcion="Avances, decisiones y aprendizajes del laboratorio open source NiniDev20, contados en el momento."
/>

<svelte:head>
	<link rel="alternate" type="application/rss+xml" title="Bitácora de NiniDev20" href="/bitacora/rss.xml" />
</svelte:head>

<main class="pagina">
	<p class="consola" aria-hidden="true">&gt; git log</p>
	<h1>Bitácora</h1>
	<p class="entrada">
		Lo que voy construyendo, decidiendo y aprendiendo, contado en el momento. También llega al
		Discord y por <a href="/bitacora/rss.xml">RSS</a>.
	</p>

	<ol class="lista">
		{#each entradas as e (e.slug)}
			<li>
				<article>
					<time datetime={e.fecha}>{fechaLarga(e.fecha)}</time>
					<h2><a href="/bitacora/{e.slug}">{e.titulo}</a></h2>
					<p>{e.resumen}</p>
				</article>
			</li>
		{/each}
	</ol>
</main>

<style>
	.lista {
		list-style: none;
		margin: 2rem 0 0;
		padding: 0;
		display: grid;
		gap: 0.25rem;
	}

	article {
		padding: 1.25rem 0;
		border-top: 1px solid var(--borde);
	}

	time {
		font-family: var(--fuente-codigo);
		font-size: 0.85rem;
		color: var(--texto-tenue);
	}

	h2 {
		margin: 0.35rem 0 0.5rem !important;
	}

	h2 a {
		color: var(--texto);
		text-decoration: none;
	}

	h2 a:hover {
		color: var(--lila);
		text-decoration: underline;
	}

	article p {
		margin: 0 !important;
	}
</style>
