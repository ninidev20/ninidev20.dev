<!--
	Escena 4 · Nadie se queda fuera (spec, sección 6).
	Píxeles morados sueltos se acercan y se conectan hasta formar una red.

	La posición final de cada píxel y de dónde llega están en `red.ts`. La red
	usa la línea de tiempo `--red` de su marco: los píxeles llegan primero y las
	líneas se trazan después. Sin animaciones se ve la red ya formada.
-->
<script lang="ts">
	import Escena from './Escena.svelte';
	import { LIENZO, NODOS, aristas } from './red';

	const LADO = 16;
	const lineas = aristas(NODOS, 3);
	/** Los cinco violetas de Nini, del más brillante al más profundo. */
	const tonos = ['#d865fb', '#bd4bfb', '#a135fb', '#8f26fa', '#7020f6'];
</script>

<Escena id="nadie-fuera" titulo="nadie-fuera-titulo" class="nadie-fuera">
	<div class="escenario">
		<div class="texto revelar">
			<h2 id="nadie-fuera-titulo">Nadie se queda fuera.</h2>
			<p style="--orden: 1">
				Ni por dinero ni por tener una computadora lenta. Aquí tienes una comunidad al lado que te
				ayuda a crear.
			</p>
		</div>

		<div class="marco">
			<svg class="red" viewBox="0 0 {LIENZO.ancho} {LIENZO.alto}" aria-hidden="true">
				<g class="lineas">
					{#each lineas as [a, b], i (i)}
						<line
							x1={NODOS[a].x}
							y1={NODOS[a].y}
							x2={NODOS[b].x}
							y2={NODOS[b].y}
							style="transform-origin: {NODOS[a].x}px {NODOS[a].y}px; --orden: {i % 6}"
						/>
					{/each}
				</g>
				<g class="pixeles">
					{#each NODOS as n, i (i)}
						<rect
							x={n.x - LADO / 2}
							y={n.y - LADO / 2}
							width={LADO}
							height={LADO}
							rx="3"
							fill={tonos[n.tono]}
							style="--dx: {n.dx}px; --dy: {n.dy}px"
						/>
					{/each}
				</g>
			</svg>
		</div>
	</div>
</Escena>

<style>
	.escenario {
		width: 100%;
		max-width: 72rem;
		margin: 0 auto;
		padding: clamp(3rem, 10vw, 6rem) clamp(1.25rem, 5vw, 3rem);
		display: grid;
		gap: clamp(2rem, 6vw, 3.5rem);
		align-items: center;
	}

	.texto {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	h2 {
		margin: 0;
		font-family: var(--fuente-titulo);
		font-size: clamp(1.75rem, 6.5vw, 3rem);
		line-height: 1.1;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}

	.texto p {
		margin: 0;
		color: var(--texto-suave);
		font-size: clamp(1.05rem, 2.8vw, 1.25rem);
		text-wrap: pretty;
	}

	.red {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}

	.lineas line {
		stroke: var(--violeta-claro);
		stroke-width: 2;
		stroke-linecap: round;
		opacity: 0.55;
		transform-box: view-box;
	}

	.pixeles rect {
		transform-box: fill-box;
		transform-origin: center;
	}

	@media (min-width: 860px) {
		.escenario {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
			column-gap: clamp(2.5rem, 5vw, 4.5rem);
		}
	}

	@supports (animation-timeline: view()) {
		.marco {
			view-timeline: --red block;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		@supports (animation-timeline: view()) {
			.pixeles rect {
				animation-name: acercar-pixel;
				animation-timing-function: cubic-bezier(0.2, 0.7, 0.3, 1);
				animation-fill-mode: both;
				animation-timeline: --red;
				animation-range: entry 10% cover 45%;
			}

			.lineas line {
				animation-name: trazar-linea;
				animation-timing-function: ease-out;
				animation-fill-mode: both;
				animation-timeline: --red;
				animation-range-start: cover calc(40% + var(--orden) * 2%);
				animation-range-end: cover calc(52% + var(--orden) * 2%);
			}
		}
	}

	@keyframes acercar-pixel {
		from {
			opacity: 0.35;
			transform: translate(var(--dx), var(--dy)) scale(0.6);
		}
	}

	@keyframes trazar-linea {
		from {
			opacity: 0;
			transform: scale(0);
		}
	}
</style>
