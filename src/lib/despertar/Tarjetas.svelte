<!--
	Tarjetas de juegos (portada y /games/). Llegan en cascada al entrar en pantalla.
	Sin JavaScript se ven todas, en orden, con su enlace real.
-->
<script lang="ts">
	import type { Experiencia } from '#lib/destinos.ts';
	import { alEntrar, cascada } from './movimiento';
	import Vitrina from '#lib/vitrinas/Vitrina.svelte';
	import type { Sola } from '#lib/vitrinas/myria/escena.ts';

	/** Isla de Myria que se ve viva en cada tarjeta (se baja al acercarse; antes, su ilustración). */
	const ISLA: Record<string, Sola> = { construye: 'construye', buscaminas: 'buscaminas', 'vuelta-al-faro': 'faro' };

	let {
		lista,
		visibles,
		conResumen = false,
		mazo = $bindable()
	}: {
		lista: Experiencia[];
		/** Ids que se ven; sin filtro, todas. */
		visibles?: Set<string>;
		conResumen?: boolean;
		mazo?: HTMLUListElement;
	} = $props();
</script>

<ul class="mazo" bind:this={mazo} {@attach alEntrar(cascada)}>
	{#each lista as e (e.id)}
		<li data-tarjeta data-categoria={e.categoria} hidden={visibles ? !visibles.has(e.id) : undefined}>
			<article class="tarjeta">
				{#if ISLA[e.id]}
					<Vitrina
						clase="miniatura"
						proporcion="2 / 1"
						necesita3d
						etiqueta="{e.nombre} en 3D"
						cargar={() => import('#lib/vitrinas/myria/escena.ts').then((m) => m.miniaturas[ISLA[e.id]])}
					>
						{#snippet poster()}
							<img src={e.ilustracion} alt="" width="800" height="380" loading="lazy" decoding="async" />
						{/snippet}
					</Vitrina>
				{:else}
					<img src={e.ilustracion} alt="" width="800" height="380" loading="lazy" decoding="async" />
				{/if}
				<div class="cuerpo">
					<p class="etiqueta">{e.etiqueta}</p>
					<h3>{e.nombre}</h3>
					{#if conResumen}<p class="resumen">{e.resumen}</p>{/if}
					<a href={e.accion.href} rel={e.accion.externo ? 'external' : undefined}
						>{e.accion.texto}<span class="solo-lectores">: {e.nombre}</span>
						<span aria-hidden="true">→</span></a
					>
				</div>
			</article>
		</li>
	{/each}
</ul>

<style>
	.mazo {
		list-style: none;
		margin: 1.5rem 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.75rem;
	}

	/* Las tarjetas se inclinan hacia el mouse (efectos.ts en la portada). */
	li {
		perspective: 900px;
	}

	li[hidden] {
		display: none;
	}

	.tarjeta {
		height: 100%;
		display: flex;
		flex-direction: column;
		overflow: hidden;
		border: 1px solid #ffffff2d;
		border-radius: 0.75rem;
		background: #211831;
	}

	img {
		width: 100%;
		aspect-ratio: 2 / 1;
		object-fit: cover;
		background: #171126;
	}

	/* Cielo de Isla Umbral detrás de la isla (la escena se dibuja transparente). */
	.tarjeta :global(.miniatura) {
		border-radius: 0;
		background: linear-gradient(180deg, #7f72c6 0%, #c9a6cf 55%, #f2c4ae 100%);
	}

	.cuerpo {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		padding: 0.85rem 0.85rem 0.4rem;
	}

	.etiqueta {
		margin: 0;
		color: #dbc4ff;
		font: 600 0.69rem/1.45 var(--fuente-codigo);
		letter-spacing: 0.1em;
	}

	h3 {
		margin: 0.2rem 0 0;
		font-family: var(--fuente-titulo);
		font-size: clamp(1.05rem, 2vw, 1.5rem);
		line-height: 1.16;
		letter-spacing: -0.03em;
	}

	.resumen {
		margin: 0.4rem 0 0;
		color: #bfbbcb;
		font-size: 0.9rem;
		line-height: 1.5;
	}

	a {
		margin-top: auto;
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		min-height: 2.75rem;
		color: #e8d6ff;
		font-size: 0.9rem;
		font-weight: 700;
		text-decoration: none;
	}

	a:hover {
		color: #fff;
		text-decoration: underline;
		text-underline-offset: 0.25em;
	}

	@media (max-width: 42.5rem) {
		.mazo {
			grid-template-columns: minmax(0, 1fr);
		}

		.tarjeta {
			flex-direction: row;
		}

		img {
			width: 5.6rem;
			flex-shrink: 0;
			aspect-ratio: auto;
			height: auto;
			align-self: stretch;
		}

		/* La isla viva ocupa el lugar de la ilustración, un poco más ancha para que se lea. */
		.tarjeta :global(.miniatura) {
			width: 6.5rem;
			flex-shrink: 0;
			aspect-ratio: auto !important;
			align-self: stretch;
		}

		.tarjeta :global(.miniatura img) {
			width: 100%;
			height: 100%;
		}

		.cuerpo {
			min-width: 0;
		}

		.resumen {
			font-size: 0.85rem;
		}
	}
</style>
