<script lang="ts">
	import Seo from '#lib/Seo.svelte';
	import { proyectos } from '#lib/proyectos.ts';
</script>

<Seo titulo="Proyectos · NiniDev20" descripcion="Los proyectos open source de NiniDev20. Cada uno aparece aquí el día que su código es público." />

<main class="pagina">
	<p class="consola" aria-hidden="true">&gt; ls proyectos/</p>
	<h1>Proyectos</h1>
	<p class="entrada">
		Cada proyecto aparece aquí el día que su código se hace público. Todos son open source.
	</p>

	<ul class="lista">
		{#each proyectos as p (p.slug)}
			<li>
				<article class="tarjeta">
					<div class="cabeza">
						<h2>{p.titulo}</h2>
						<span class="estado">{p.estado}</span>
					</div>
					<p>{p.resumen}</p>
					<div class="enlaces">
						<a href={p.repo} rel="noopener">Código en GitHub<span class="solo-lectores"> de {p.titulo}</span></a>
						{#if p.demo}
							<a href={p.demo} rel="external noopener">Verlo en vivo<span class="solo-lectores">: {p.titulo}</span></a>
						{/if}
					</div>
				</article>
			</li>
		{/each}
	</ul>
</main>

<style>
	.lista {
		list-style: none;
		margin: 2rem 0 0;
		padding: 0;
		display: grid;
		gap: 1rem;
	}

	.tarjeta {
		background: var(--superficie);
		border: 1px solid var(--borde);
		border-radius: 1rem;
		padding: 1.25rem 1.4rem;
	}

	.cabeza {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem 1rem;
	}

	.tarjeta h2 {
		margin: 0;
		font-size: 1.35rem;
	}

	.estado {
		font-family: var(--fuente-codigo);
		font-size: 0.85rem;
		color: var(--lila);
		border: 1px solid var(--borde);
		border-radius: 999px;
		padding: 0.15rem 0.7rem;
	}

	.tarjeta p {
		margin: 0.75rem 0 0.5rem;
	}

	.enlaces {
		display: flex;
		flex-wrap: wrap;
		gap: 0 1.25rem;
	}

	.enlaces a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		font-weight: 600;
	}
</style>
