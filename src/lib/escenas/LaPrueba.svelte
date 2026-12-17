<!--
	Escena 6 · La prueba (spec, sección 6): lo que ya está en vivo.
	Lee los proyectos del mismo contenido que /proyectos. Las últimas entradas
	de la bitácora se suman aquí cuando exista (#4, #7).
-->
<script lang="ts">
	import Escena from './Escena.svelte';
	import { proyectos } from '#lib/proyectos.ts';
</script>

<Escena id="la-prueba" titulo="la-prueba-titulo" class="la-prueba">
	<div class="escenario">
		<div class="texto revelar">
			<p class="consola" aria-hidden="true">&gt; ls proyectos/</p>
			<h2 id="la-prueba-titulo">Esto ya está en vivo.</h2>
			<p class="entrada" style="--orden: 1">
				Todo con el código abierto. Entra, pruébalo y, si quieres, ayúdanos a construirlo.
			</p>
		</div>

		<ul class="tarjetas revelar">
			{#each proyectos as p, i (p.slug)}
				<li class="tarjeta" style="--orden: {i}">
					<div class="cabeza">
						<h3>{p.titulo}</h3>
						<span class="estado">{p.estado}</span>
					</div>
					<p>{p.resumen}</p>
					<div class="enlaces">
						{#if p.demo}
							<a href={p.demo} rel="external noopener"
								>Verlo en vivo<span class="solo-lectores">: {p.titulo}</span></a
							>
						{/if}
						<a href={p.repo} rel="noopener">Código<span class="solo-lectores"> de {p.titulo}</span></a>
					</div>
				</li>
			{/each}
		</ul>

		<p class="todos revelar"><span><a href="/proyectos">Ver todos los proyectos</a></span></p>
	</div>
</Escena>

<style>
	.escenario {
		width: 100%;
		max-width: 72rem;
		margin: 0 auto;
		padding: clamp(3rem, 10vw, 6rem) clamp(1.25rem, 5vw, 3rem);
		display: flex;
		flex-direction: column;
		gap: clamp(1.75rem, 5vw, 3rem);
	}

	.texto {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	h2 {
		margin: 0;
		font-family: var(--fuente-titulo);
		font-size: clamp(1.75rem, 6.5vw, 3rem);
		line-height: 1.1;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}

	.entrada {
		margin: 0;
		max-width: 40rem;
		font-size: clamp(1.05rem, 3vw, 1.25rem);
		color: var(--texto-suave);
		text-wrap: pretty;
	}

	.tarjetas {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 1rem;
	}

	.tarjeta {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		padding: clamp(1.25rem, 4vw, 1.75rem);
		background: var(--superficie);
		border: 1px solid var(--borde);
		border-radius: 1.25rem;
	}

	.cabeza {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem 1rem;
	}

	h3 {
		margin: 0;
		font-family: var(--fuente-titulo);
		font-size: clamp(1.35rem, 4.5vw, 1.6rem);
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
		margin: 0;
		color: var(--texto-suave);
		text-wrap: pretty;
	}

	.enlaces {
		margin-top: auto;
		display: flex;
		flex-wrap: wrap;
		gap: 0 1.25rem;
	}

	.enlaces a,
	.todos a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		font-weight: 600;
	}

	.todos {
		margin: 0;
	}

	.todos > span {
		display: block;
	}

	@media (min-width: 860px) {
		.tarjetas {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
