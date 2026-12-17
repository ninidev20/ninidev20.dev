<!--
	Nini despierta en la portada: la misma animación de la escena «Despertar»
	de la película (cursor que teclea `> nini.wake()`, ojos, anillo, destello
	y píxeles), ahora como protagonista de la bienvenida.

	Va incrustada en el HTML (sin pedir nada a la red), así que se ve al instante.
	Es CSS puro: sin JavaScript y, con movimiento reducido, se ve en su estado final.
-->
<script lang="ts" module>
	import { duracionTecleo, teclear } from '../escenas/tecleo';

	const comando = 'nini.wake()';
	const tiempos = { inicioMs: 250, pasoMs: 45 };
	const teclas = teclear(comando, tiempos);
	/** Cuando se «pulsa Enter»: de aquí cuelga todo el encendido. */
	const enter = duracionTecleo(comando, tiempos);
	/** Lo que tarda el despertar completo (tecleo, ojos, anillo, destello y píxeles). */
	export const duracionDespertar = enter + 1800;
</script>

<script lang="ts">
	import niniSvg from '../../../static/brand/nini.svg?raw';
	import { niniDecorativa } from '../escenas/nini';

	const nini = niniDecorativa(niniSvg);
</script>

<div
	class="nini-animada"
	aria-hidden="true"
	style="--enter: {enter}ms; --teclas: {teclas.length}; --paso: {tiempos.pasoMs}ms; --inicio: {tiempos.inicioMs}ms"
>
	<p class="consola">
		<span class="prompt">&gt;</span>
		<span class="comando"
			>{#each teclas as t, i (i)}<span class="tecla" style="--retraso: {t.retrasoMs}ms"
					>{t.caracter}</span
				>{/each}<span class="cursor"></span></span
		>
	</p>
	<div class="encendido">
		<div class="flotar">
			<div class="aura"></div>
			<!-- eslint-disable-next-line svelte/no-at-html-tags -- SVG propio del repo -->
			{@html nini}
		</div>
	</div>
</div>

<style>
	/* ---------- Estado final (lo que se ve sin animaciones) ---------- */

	.nini-animada {
		display: contents;
	}

	/* La consola queda debajo de Nini, centrada, como una pastilla de terminal. */
	.consola {
		position: absolute;
		left: 50%;
		bottom: 0;
		translate: -50% 0;
		margin: 0;
		padding: 0.4rem 0.85rem;
		border: 1px solid #554171;
		border-radius: 999px;
		background: rgb(24 20 42 / 0.75);
		color: #d3baf6;
		font: 600 0.8rem/1.2 var(--fuente-codigo);
		white-space: nowrap;
	}

	.prompt {
		color: #a58bc9;
	}

	.cursor {
		display: inline-block;
		width: 0.6ch;
		height: 1.1em;
		margin-left: 0.1ch;
		vertical-align: text-bottom;
		background: currentColor;
	}

	.encendido {
		width: var(--nini-ancho, 62%);
		height: var(--nini-alto, auto);
		aspect-ratio: 1;
	}

	.flotar {
		position: relative;
		isolation: isolate;
		height: 100%;
	}

	.aura {
		position: absolute;
		inset: -8%;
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

	.nini-animada :global(svg) {
		display: block;
		width: 100%;
		height: 100%;
		overflow: visible;
	}

	/* El arte ya tiene su fondo morado: sin el cuadrado negro, Nini queda recortada. */
	.nini-animada :global(#nini-fondo) {
		display: none;
	}

	/* ---------- Encendido: corre una vez al cargar ---------- */

	@media (prefers-reduced-motion: no-preference) {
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

		.nini-animada :global(#nini-ojo-izq),
		.nini-animada :global(#nini-ojo-der) {
			transform-box: fill-box;
			transform-origin: center;
			animation:
				abrir-ojos 420ms cubic-bezier(0.3, 1.4, 0.5, 1) calc(var(--enter) + 300ms) both,
				parpadear 6s ease-in-out calc(var(--enter) + 4s) infinite;
		}

		/* Las dos mitades del anillo giran juntas alrededor de la cabeza. */
		.nini-animada :global(#nini-anillo-atras),
		.nini-animada :global(#nini-anillo-frente) {
			transform-box: view-box;
			transform-origin: 648px 746px;
			animation: trazar-anillo 950ms cubic-bezier(0.16, 1, 0.3, 1) calc(var(--enter) + 120ms) both;
		}

		.nini-animada :global(#nini-destello) {
			transform-box: fill-box;
			transform-origin: center;
			animation: brillar-destello 560ms cubic-bezier(0.3, 1.5, 0.5, 1) calc(var(--enter) + 700ms)
				both;
		}

		.nini-animada :global(#nini-pixeles rect) {
			transform-box: fill-box;
			transform-origin: center;
			animation: encender-pixel 320ms cubic-bezier(0.3, 1.6, 0.5, 1) both;
		}

		.nini-animada :global(#nini-pixeles rect:nth-child(1)) {
			animation-delay: calc(var(--enter) + 820ms);
		}
		.nini-animada :global(#nini-pixeles rect:nth-child(4)) {
			animation-delay: calc(var(--enter) + 880ms);
		}
		.nini-animada :global(#nini-pixeles rect:nth-child(2)) {
			animation-delay: calc(var(--enter) + 940ms);
		}
		.nini-animada :global(#nini-pixeles rect:nth-child(5)) {
			animation-delay: calc(var(--enter) + 1000ms);
		}
		.nini-animada :global(#nini-pixeles rect:nth-child(3)) {
			animation-delay: calc(var(--enter) + 1060ms);
		}
		.nini-animada :global(#nini-pixeles rect:nth-child(6)) {
			animation-delay: calc(var(--enter) + 1120ms);
		}

		.flotar {
			animation: flotar 6s ease-in-out calc(var(--enter) + 1800ms) infinite;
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
			transform: translateY(-8px);
		}
	}
</style>
