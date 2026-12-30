<!--
	El estante: una ventana por juego. Crece solo: con un número impar, el primero ocupa toda la
	fila; el resto va de dos en dos.
-->
<script lang="ts">
	import { accionDe, seJuega, type Juego } from '#lib/juegos.ts';
	import Gustos from '#lib/gustos/Gustos.svelte';
	import Gente from '#lib/numeros/Gente.svelte';
	import Estado from './Estado.svelte';
	import Ventana from './Ventana.svelte';

	let { lista }: { lista: readonly Juego[] } = $props();
</script>

<ul class="estante">
	{#each lista as j (j.id)}
		{@const accion = accionDe(j)}
		<li>
			<article class="juego" style:--acento={j.acento} style:--fondo={j.fondo}>
				<div class="mundo">
					<Ventana juego={j} />
					{#if seJuega(j)}<Gente id={j.id} />{/if}
				</div>
				<div class="texto">
					<p class="linea"><Estado estado={j.estado} /> <span>{j.genero}</span></p>
					<h3>{j.nombre}</h3>
					<p>{j.resumen}</p>
					<div class="pie">
						<a class:jugable={seJuega(j)} href={accion.href} rel={accion.externo ? 'external noopener' : undefined}
							>{accion.texto}<span class="solo-lectores"> de {j.nombre}</span> <span aria-hidden="true">→</span></a
						>
						<Gustos id={j.id} nombre={j.nombre} />
					</div>
				</div>
			</article>
		</li>
	{/each}
</ul>

<style>
	.estante {
		list-style: none;
		margin: 2rem 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1.25rem;
	}

	.juego {
		position: relative;
		isolation: isolate;
		height: 100%;
		display: flex;
		flex-direction: column;
		overflow: hidden;
		border-radius: 1rem;
		background: var(--fondo);
		color: #fff;
	}

	.mundo {
		position: relative;
		aspect-ratio: 16 / 9;
		overflow: hidden;
		background: var(--fondo);
	}

	.texto {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		padding: 1.15rem 1.25rem 0.75rem;
	}

	p {
		margin: 0;
		color: #ece6f2;
		line-height: 1.5;
	}

	.linea {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem 0.75rem;
		font-size: 0.92rem;
	}

	h3 {
		margin: 0.6rem 0 0.35rem;
		color: var(--acento);
		font-family: var(--fuente-titulo);
		font-size: clamp(1.9rem, 4vw, 2.6rem);
		line-height: 1.05;
		letter-spacing: -0.03em;
	}

	.pie {
		--lado: end;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		width: 100%;
		margin-top: auto;
		padding-top: 0.4rem;
	}

	a {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		min-height: 3.1rem;
		color: var(--acento);
		font-weight: 700;
		text-decoration: none;
	}

	/* Un solo enlace por juego, con los controles de la tarjeta por encima. */
	a.jugable::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 1;
	}

	.juego :global(button) {
		z-index: 2;
	}

	a:hover {
		color: #fff;
		text-decoration: underline;
		text-underline-offset: 0.25em;
	}

	.juego :focus-visible {
		outline-color: #fff;
	}

	/* Impar: el primero se estira a lo ancho, con el texto al lado de su mundo. */
	@media (min-width: 56rem) {
		li:first-child:nth-last-child(odd) {
			grid-column: 1 / -1;
		}
		li:first-child:nth-last-child(odd) .juego {
			display: grid;
			grid-template-columns: minmax(0, 1.9fr) minmax(0, 1fr);
		}
		li:first-child:nth-last-child(odd) .texto {
			justify-content: center;
			padding: 1.5rem 1.75rem;
		}
		li:first-child:nth-last-child(odd) .pie {
			margin-top: 0.6rem;
		}
	}

	@media (max-width: 42.5rem) {
		.estante {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
