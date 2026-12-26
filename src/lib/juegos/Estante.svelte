<!--
	El estante: una ventana por juego. Crece solo: con un número impar, el primero ocupa toda la
	fila; el resto va de dos en dos.
-->
<script lang="ts">
	import Vitrina from '#lib/vitrinas/Vitrina.svelte';
	import { accionDe, type Juego } from '#lib/juegos.ts';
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
					{#if j.id === 'myria'}
						<!-- Myria ya tiene su mundo en 3D: se ve vivo en vez de un video. -->
						<Vitrina clase="cielo" proporcion="" necesita3d etiqueta={j.descripcion} cargar={() => import('#lib/vitrinas/myria/escena.ts').then((m) => m.miniaturas.construye)}>
							{#snippet poster()}<img src={j.poster} alt="" width="1280" height="720" loading="lazy" decoding="async" />{/snippet}
						</Vitrina>
					{:else}
						<Ventana juego={j} />
					{/if}
				</div>
				<div class="texto">
					<p class="linea"><Estado estado={j.estado} /> <span>{j.genero}</span></p>
					<h3>{j.nombre}</h3>
					<p>{j.resumen}</p>
					<a href={accion.href} rel={accion.externo ? 'external noopener' : undefined}
						>{accion.texto}<span class="solo-lectores"> de {j.nombre}</span> <span aria-hidden="true">→</span></a
					>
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

	.mundo :global(.cielo) {
		position: absolute;
		inset: 0;
		border-radius: 0;
		background: linear-gradient(180deg, #7f72c6 0%, #c9a6cf 55%, #f2c4ae 100%);
	}

	.mundo :global(.cielo img) {
		object-fit: cover;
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

	a {
		margin-top: auto;
		padding-top: 0.4rem;
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		min-height: 3.1rem;
		color: var(--acento);
		font-weight: 700;
		text-decoration: none;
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
		li:first-child:nth-last-child(odd) a {
			margin-top: 0.6rem;
		}
	}

	@media (max-width: 42.5rem) {
		.estante {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
