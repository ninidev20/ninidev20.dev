<!--
	El juego destacado, grande y con su botón. Es siempre el más nuevo de
	src/lib/juegos.ts.
-->
<script lang="ts">
	import { destinos } from '#lib/destinos.ts';
	import { accionDe, seJuega, type Juego } from '#lib/juegos.ts';
	import Gustos from '#lib/gustos/Gustos.svelte';
	import Gente from '#lib/numeros/Gente.svelte';
	import Estado from './Estado.svelte';
	import Ventana from './Ventana.svelte';

	let { juego }: { juego: Juego } = $props();
	const accion = $derived(accionDe(juego));
</script>

<section class="capitulo destacado" id="destacado" aria-labelledby="destacado-titulo" style:--acento={juego.acento}>
	<div class="dentro">
		<div class="mundo" style:--fondo={juego.fondo}><Ventana {juego} />{#if seJuega(juego)}<Gente id={juego.id} />{/if}</div>
		<div class="ficha">
			<p class="rotulo">Juego destacado</p>
			<h2 id="destacado-titulo">{juego.nombre}</h2>
			<p class="linea"><Estado estado={juego.estado} /> <span>{juego.genero}</span></p>
			<p>{juego.frase} {juego.resumen}</p>
			<div class="acciones">
				<a class="boton" href={accion.href} rel={accion.externo ? 'external noopener' : undefined}
					>{accion.texto}<span class="solo-lectores"> de {juego.nombre}</span></a
				>
				<a class="segundo" href={destinos.juegos.href}>Ver todo en Recreo <span aria-hidden="true">→</span></a>
			</div>
			<div class="gustos"><Gustos id={juego.id} nombre={juego.nombre} /></div>
		</div>
	</div>
</section>

<style>
	section.destacado.capitulo {
		padding: clamp(2rem, 5vw, 4rem) 0;
	}

	.dentro {
		display: grid;
		gap: 1.5rem clamp(1.5rem, 3vw, 2.75rem);
		align-items: center;
		width: var(--ancho);
		margin-inline: auto;
	}

	.mundo {
		position: relative;
		aspect-ratio: 16 / 9;
		overflow: hidden;
		border-radius: 1rem;
		background: var(--fondo);
	}

	.rotulo {
		color: #ffca44;
		font-weight: 700;
	}

	section.destacado h2 {
		margin: 0.2rem 0 0.6rem;
	}

	.linea {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem 0.75rem;
		margin-bottom: 0.75rem;
		font-size: 0.92rem;
	}

	p {
		margin: 0;
		line-height: 1.55;
	}

	.acciones {
		margin-top: 1.25rem;
	}

	.acciones > .boton,
	.acciones > .boton:hover {
		min-height: 3.1rem;
		padding: 0.6rem 1.6rem;
		border: 0;
		border-radius: 0.7rem;
		background: #ffca44;
		color: #14061c;
		font-weight: 700;
	}

	.acciones > .boton:hover {
		filter: brightness(1.08);
	}

	.gustos {
		margin: 0.5rem 0 0 -0.6rem;
	}

	@media (min-width: 56rem) {
		.dentro {
			grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);
		}
	}
</style>
