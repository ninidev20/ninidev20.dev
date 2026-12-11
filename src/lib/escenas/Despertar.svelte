<!--
	Escena 1 · Despertar (spec, sección 6).
	Pantalla oscura, un cursor teclea `> nini.wake()`, Nini se enciende
	(ojos, anillo, destello y píxeles) y llega el titular.

	El encendido corre solo al cargar. La salida sigue al scroll con la línea de
	tiempo `--escena`. Sin animaciones, todo se ve en su estado final.
-->
<script lang="ts">
	import niniSvg from '../../../static/brand/nini.svg?raw';
	import { discord, repo } from '../sitio';
	import Escena from './Escena.svelte';
	import { niniDecorativa } from './nini';
	import { duracionTecleo, teclear } from './tecleo';

	const comando = 'nini.wake()';
	const tiempos = { inicioMs: 350, pasoMs: 45 };
	const teclas = teclear(comando, tiempos);
	/** Cuando se «pulsa Enter»: de aquí cuelga todo el encendido. */
	const enter = duracionTecleo(comando, tiempos);
	const nini = niniDecorativa(niniSvg);
</script>

<Escena
	id="despertar"
	titulo="despertar-titulo"
	class="despertar"
	style="--enter: {enter}ms; --teclas: {teclas.length}; --paso: {tiempos.pasoMs}ms; --inicio: {tiempos.inicioMs}ms"
>
	<div class="escenario">
		<p class="consola sale" aria-hidden="true">
			<span class="prompt">&gt;</span>
			<span class="comando"
				>{#each teclas as t, i (i)}<span class="tecla" style="--retraso: {t.retrasoMs}ms"
						>{t.caracter}</span
					>{/each}<span class="cursor"></span></span
			>
		</p>

		<div class="nini" aria-hidden="true">
			<div class="encendido">
				<div class="flotar">
					<div class="aura"></div>
					<!-- eslint-disable-next-line svelte/no-at-html-tags -- SVG propio del repo -->
					{@html nini}
				</div>
			</div>
		</div>

		<div class="texto sale">
			<h1 id="despertar-titulo" class="aparece" style="--orden: 0">
				Un laboratorio open source para experimentar, construir y compartir.
			</h1>
			<p class="intro aparece" style="--orden: 1">
				Soy Ricardo Sanjur, <strong>NiniDev20</strong>. Esta web está en obra, pero la comunidad ya
				está abierta: ven a crear con nosotros.
			</p>
			<div class="acciones aparece" style="--orden: 2">
				<a class="boton principal" href={discord} rel="noopener">Únete al Discord</a>
				<a class="boton" href={repo} rel="noopener">Mira cómo se construye</a>
			</div>
		</div>
	</div>
</Escena>

<style>
	/* ---------- Estado final (lo que se ve sin animaciones) ---------- */

	.escenario {
		width: 100%;
		max-width: 72rem;
		margin: 0 auto;
		padding: clamp(1rem, 4vw, 2.5rem) clamp(1.25rem, 5vw, 3rem) clamp(2.5rem, 7vw, 4.5rem);
		display: grid;
		grid-template-areas: 'consola' 'nini' 'texto';
		justify-items: center;
		gap: clamp(1rem, 4vw, 1.75rem);
		text-align: center;
	}

	.consola {
		grid-area: consola;
		margin: 0;
		font-family: var(--fuente-codigo);
		font-size: clamp(1rem, 3.6vw, 1.15rem);
		color: var(--violeta-claro);
		white-space: nowrap;
	}

	.prompt {
		color: var(--texto-tenue);
	}

	.cursor {
		display: inline-block;
		width: 0.6ch;
		height: 1.15em;
		margin-left: 0.1ch;
		vertical-align: text-bottom;
		background: currentColor;
	}

	.nini {
		grid-area: nini;
		width: min(68vw, 21rem);
	}

	.flotar {
		position: relative;
		isolation: isolate;
	}

	.aura {
		position: absolute;
		inset: -14%;
		z-index: -1;
		border-radius: 50%;
		background: radial-gradient(
			circle,
			rgb(112 32 246 / 0.55) 0%,
			rgb(216 101 251 / 0.18) 42%,
			rgb(112 32 246 / 0) 68%
		);
		opacity: 0.7;
	}

	.nini :global(svg) {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}

	/* La página ya es del negro de Nini: sin el cuadrado de fondo queda «recortada». */
	.nini :global(#nini-fondo) {
		display: none;
	}

	.texto {
		grid-area: texto;
		max-width: 38rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1.1rem;
	}

	h1 {
		margin: 0;
		font-family: var(--fuente-titulo);
		font-size: clamp(1.85rem, 7vw, 3.4rem);
		line-height: 1.08;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}

	.intro {
		margin: 0;
		color: var(--texto-suave);
		font-size: clamp(1.05rem, 2.8vw, 1.25rem);
		text-wrap: pretty;
	}

	.acciones {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.75rem;
		margin-top: 0.4rem;
	}

	@media (min-width: 860px) {
		.escenario {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
			grid-template-areas: 'nini consola' 'nini texto';
			grid-template-rows: auto auto;
			align-content: center;
			justify-items: start;
			column-gap: clamp(2.5rem, 5vw, 4.5rem);
			row-gap: 1rem;
			text-align: start;
		}

		.consola {
			align-self: end;
		}

		.nini {
			width: 100%;
			max-width: 30rem;
			justify-self: center;
		}

		.texto {
			align-items: flex-start;
		}

		.acciones {
			justify-content: flex-start;
		}
	}

	/* ---------- Encendido: corre una vez al cargar ---------- */

	@media (prefers-reduced-motion: no-preference) {
		/* El cursor arranca justo después del «> » y avanza una letra por paso. */
		.cursor {
			animation:
				avanzar-cursor calc(var(--teclas) * var(--paso)) steps(var(--teclas), jump-start)
					var(--inicio) both,
				parpadear-cursor 1.05s steps(1) infinite;
		}

		.tecla {
			animation: aparecer 1ms var(--retraso) both;
		}

		.encendido {
			animation: encender 650ms cubic-bezier(0.2, 0.8, 0.2, 1) var(--enter) both;
		}

		.aura {
			animation: destellar-aura 1300ms ease-out calc(var(--enter) + 150ms) both;
		}

		.nini :global(#nini-ojo-izq),
		.nini :global(#nini-ojo-der) {
			transform-box: fill-box;
			transform-origin: center;
			animation:
				abrir-ojos 420ms cubic-bezier(0.3, 1.4, 0.5, 1) calc(var(--enter) + 300ms) both,
				parpadear 6s ease-in-out calc(var(--enter) + 4s) infinite;
		}

		/* Las dos mitades del anillo giran juntas alrededor de la cabeza. */
		.nini :global(#nini-anillo-atras),
		.nini :global(#nini-anillo-frente) {
			transform-box: view-box;
			transform-origin: 648px 746px;
			animation: trazar-anillo 950ms cubic-bezier(0.16, 1, 0.3, 1) calc(var(--enter) + 120ms) both;
		}

		.nini :global(#nini-destello) {
			transform-box: fill-box;
			transform-origin: center;
			animation: brillar-destello 560ms cubic-bezier(0.3, 1.5, 0.5, 1) calc(var(--enter) + 700ms)
				both;
		}

		.nini :global(#nini-pixeles rect) {
			transform-box: fill-box;
			transform-origin: center;
			animation: encender-pixel 320ms cubic-bezier(0.3, 1.6, 0.5, 1) both;
		}

		.nini :global(#nini-pixeles rect:nth-child(1)) {
			animation-delay: calc(var(--enter) + 820ms);
		}
		.nini :global(#nini-pixeles rect:nth-child(4)) {
			animation-delay: calc(var(--enter) + 880ms);
		}
		.nini :global(#nini-pixeles rect:nth-child(2)) {
			animation-delay: calc(var(--enter) + 940ms);
		}
		.nini :global(#nini-pixeles rect:nth-child(5)) {
			animation-delay: calc(var(--enter) + 1000ms);
		}
		.nini :global(#nini-pixeles rect:nth-child(3)) {
			animation-delay: calc(var(--enter) + 1060ms);
		}
		.nini :global(#nini-pixeles rect:nth-child(6)) {
			animation-delay: calc(var(--enter) + 1120ms);
		}

		.flotar {
			animation: flotar 6s ease-in-out calc(var(--enter) + 1800ms) infinite;
		}

		.aparece {
			animation: aparecer-texto 650ms cubic-bezier(0.2, 0.8, 0.2, 1)
				calc(var(--enter) + 420ms + var(--orden) * 140ms) both;
		}

		/* ---------- Salida: sigue al scroll, solo donde hay soporte ---------- */

		@supports (animation-timeline: view()) {
			.nini {
				animation-name: salir-nini;
				animation-timing-function: linear;
				animation-fill-mode: both;
				animation-timeline: --escena;
				animation-range: exit 0% exit 90%;
			}

			.sale {
				animation-name: salir-texto;
				animation-timing-function: linear;
				animation-fill-mode: both;
				animation-timeline: --escena;
				animation-range: exit 0% exit 60%;
			}
		}
	}

	@keyframes avanzar-cursor {
		from {
			transform: translateX(calc(var(--teclas) * -1ch));
		}
		to {
			transform: none;
		}
	}

	@keyframes parpadear-cursor {
		50% {
			opacity: 0;
		}
	}

	@keyframes aparecer {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	@keyframes encender {
		from {
			opacity: 0;
			transform: scale(0.9);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}

	@keyframes destellar-aura {
		0% {
			opacity: 0;
		}
		40% {
			opacity: 1;
		}
		100% {
			opacity: 0.7;
		}
	}

	@keyframes abrir-ojos {
		from {
			opacity: 0;
			transform: scaleY(0.08);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}

	@keyframes parpadear {
		0%,
		94%,
		100% {
			transform: none;
		}
		97% {
			transform: scaleY(0.12);
		}
	}

	@keyframes trazar-anillo {
		from {
			opacity: 0;
			transform: rotate(-200deg) scale(0.55);
		}
		35% {
			opacity: 1;
		}
		to {
			opacity: 1;
			transform: none;
		}
	}

	@keyframes brillar-destello {
		from {
			opacity: 0;
			transform: scale(0) rotate(-120deg);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}

	@keyframes encender-pixel {
		from {
			opacity: 0;
			transform: scale(0.2);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}

	@keyframes flotar {
		50% {
			transform: translateY(-10px);
		}
	}

	@keyframes aparecer-texto {
		from {
			opacity: 0;
			transform: translateY(16px);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}

	@keyframes salir-nini {
		to {
			opacity: 0;
			transform: translateY(-14%) scale(0.82);
		}
	}

	@keyframes salir-texto {
		to {
			opacity: 0;
			transform: translateY(-48px);
		}
	}
</style>
