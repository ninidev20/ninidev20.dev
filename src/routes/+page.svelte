<script lang="ts">
	import Seo from '#lib/Seo.svelte';
	import Comunidad from '#lib/portada/Comunidad.svelte';
	import NiniAnimada, { duracionDespertar } from '#lib/portada/NiniAnimada.svelte';
	import Herramientas from '#lib/portada/Herramientas.svelte';
	import QuienEsNini from '#lib/portada/QuienEsNini.svelte';
	import Destacado from '#lib/juegos/Destacado.svelte';
	import Estante from '#lib/juegos/Estante.svelte';
	import Ventana from '#lib/juegos/Ventana.svelte';
	import { destinos, experiencias } from '#lib/destinos.ts';
	import { destacado, juegos, myriaPorDentro } from '#lib/juegos.ts';

	/*
	 * Pasar el mouse por Nini o tocarla la despierta otra vez.
	 * Mientras despierta no se reinicia: tocar varias veces seguidas no la traba.
	 */
	let vuelta = $state(0);
	let despertando = true;
	let espera: ReturnType<typeof setTimeout> | undefined;

	function esperarDespertar() {
		despertando = true;
		clearTimeout(espera);
		espera = setTimeout(() => (despertando = false), duracionDespertar);
	}

	$effect(() => {
		esperarDespertar();
		return () => clearTimeout(espera);
	});

	/**
	 * Efectos con anime.js: se bajan cuando la página ya cargó y el navegador está libre, y no se
	 * bajan con movimiento reducido. La portada se lee completa sin ellos.
	 */
	function efectos(raiz: HTMLElement) {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		let apagar: (() => void) | undefined;
		let cancelado = false;
		const ir = () =>
			import('#lib/despertar/efectos.ts').then((m) => {
				if (!cancelado) apagar = m.encenderEfectos(raiz);
			});
		const libre = () =>
			'requestIdleCallback' in window ? requestIdleCallback(ir, { timeout: 1500 }) : setTimeout(ir, 300);
		if (document.readyState === 'complete') libre();
		else addEventListener('load', libre, { once: true });
		return () => {
			cancelado = true;
			removeEventListener('load', libre);
			apagar?.();
		};
	}

	function despertarOtraVez(e: PointerEvent) {
		if (e.type === 'pointerenter' && e.pointerType !== 'mouse') return;
		if (despertando || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		vuelta += 1;
		esperarDespertar();
	}
</script>

<Seo
	titulo="NiniDev20 · Juegos y herramientas de navegador"
	descripcion="Juegos que se abren en el navegador y herramientas abiertas para crear: Noctara, Aevora, Myria, Pumzaka, Eidos y Kinetra. Hechos en Panamá, en abierto."
/>

<!--
	Portada: sala de juegos (2026-12-26). Primero los juegos, con el destacado jugándose detrás del
	título; enseguida quién es Nini, el resto de los juegos, Myria por dentro y las herramientas. Todo sale de src/lib/juegos.ts.
-->
<main class="portada" {@attach efectos}>
	<Destacado juego={destacado}>
		{#snippet nini()}
			<!-- Decorativa: el mouse o un toque solo repiten la animación. -->
			<div class="heroe-arte" aria-hidden="true" onpointerenter={despertarOtraVez} onpointerdown={despertarOtraVez}>
				{#key vuelta}
					<NiniAnimada />
				{/key}
			</div>
		{/snippet}
	</Destacado>

	<QuienEsNini />

	<section class="capitulo juegos" id="juegos" aria-labelledby="juegos-titulo">
		<div class="dentro">
			<h2 id="juegos-titulo">¿Qué jugamos <em>hoy?</em></h2>
			<Estante lista={juegos.slice(1)} />
		</div>
	</section>

	<section class="capitulo myria" id="myria" aria-labelledby="myria-titulo">
		<div class="escenario">
			<div class="relato">
				<h2 id="myria-titulo">Myria <em>por dentro.</em></h2>
				<p>Empieza una aventura en tu propia isla o ve directo a una partida con tus amigos.</p>
				<div class="acciones">
					<a class="boton" href={destinos.myriaMundos.href} rel="external"
						>Entrar a Myria <span aria-hidden="true">→</span></a
					>
				</div>
				<ul class="partidas">
					{#each experiencias as e (e.id)}
						<li><a href={e.accion.href} rel="external">{e.nombre}</a></li>
					{/each}
				</ul>
			</div>
			<div class="toma"><Ventana juego={myriaPorDentro} /></div>
		</div>
	</section>

	<Herramientas />

	<div class="cierre">
		<Comunidad />
	</div>
</main>

<style>
	/*
	 * Una sola base y un solo ritmo: cada capítulo cambia solo su acento, y todo lo que se mueve
	 * usa la misma curva (--curva-nini) con duraciones de 420, 620 o 760 ms.
	 */
	.portada {
		--base: #120e1c;
		--texto-d: #f7f4fb;
		--suave-d: #d6d1e3;
		--acento: #c49bff;
		--curva-nini: cubic-bezier(0.16, 1, 0.3, 1);
		--aire: clamp(3.5rem, 8vw, 7rem);
		background: var(--base);
		color: var(--texto-d);
		/* Las costuras se ubican respecto de la portada; lo que sale de Myria no da barra horizontal. */
		position: relative;
		overflow-x: clip;
	}

	/* Costura entre capítulos (la arma efectos.ts): línea que se dibuja y píxeles que la recorren. */
	.portada :global(.costura) {
		position: absolute;
		left: 0;
		z-index: 1;
		width: 100%;
		height: 80px;
		overflow: visible;
		pointer-events: none;
	}
	.portada :global(.costura path) {
		fill: none;
		stroke: #d0a1f466;
		stroke-width: 1.5;
	}

	.dentro {
		width: var(--ancho);
		margin-inline: auto;
	}

	.portada :global(.capitulo h2) {
		margin: 0 0 0.85rem;
		font-family: var(--fuente-titulo);
		font-size: clamp(2.3rem, 5.1vw, 4.5rem);
		font-weight: 700;
		/* Las letras entran recortadas por renglón: con menos alto se les corta la cola a la g y la y. */
		line-height: 1.2;
		letter-spacing: -0.045em;
		text-wrap: balance;
	}

	.portada :global(.capitulo h2 em) {
		color: var(--acento);
		font-style: normal;
	}

	.relato > p {
		max-width: 40ch;
		margin: 1rem 0 1.5rem;
		color: var(--suave-d);
		font-size: clamp(1.05rem, 1.6vw, 1.15rem);
		line-height: 1.6;
	}

	.partidas {
		list-style: none;
		margin: 1rem 0 0;
		padding: 0;
	}

	.partidas a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		color: var(--acento);
		font-weight: 600;
		text-underline-offset: 0.25em;
	}

	.partidas a:hover {
		color: #fff;
	}

	.boton {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.4rem;
		min-height: 2.9rem;
		padding: 0.55rem 0.95rem;
		border: 1px solid #ffffff2d;
		border-radius: 0.5rem;
		color: var(--texto-d);
		font-size: 0.92rem;
		font-weight: 700;
		text-decoration: none;
	}

	.boton:hover {
		border-color: var(--acento);
		color: #fff;
	}

	.portada :focus-visible {
		outline-color: #fff;
	}

	/* Nini flota frente al mundo del destacado, asomada al borde de la sección que sigue. */
	.heroe-arte {
		position: absolute;
		z-index: 2;
		right: max(1rem, calc((100% - 77rem) / 2));
		bottom: -2.25rem;
		width: clamp(11rem, 19vw, 17rem);
		aspect-ratio: 1;
		display: grid;
		grid-template-rows: minmax(0, 1fr);
		place-items: center;
		padding-bottom: 2.75rem;
		--nini-ancho: 100%;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	/*
	 * Una sola base para toda la página: cada capítulo solo cambia el acento y un brillo suave de
	 * ese color que se funde con el siguiente (sin bordes ni cortes de fondo).
	 */
	.portada :global(.capitulo) {
		--brillo: color-mix(in srgb, var(--acento) 13%, transparent);
		padding: var(--aire) 0;
		background: radial-gradient(70% 55% at 72% 50%, var(--brillo), transparent 72%);
		/* El ancla deja ver el rótulo bajo la barra. */
		scroll-margin-top: 0;
	}

	.myria {
		--acento: #91edbf;
	}

	.portada :global(.herramientas) {
		--acento: #c8adff;
	}

	.escenario {
		width: var(--ancho);
		margin-inline: auto;
	}

	.relato {
		margin-bottom: clamp(1.5rem, 4vw, 2.5rem);
	}

	.relato .acciones {
		margin-bottom: 0;
	}

	/*
	 * En pantalla ancha el texto del capítulo va al lado del juego:
	 * se leen juntos.
	 */
	@media (min-width: 64rem) {
		.escenario {
			display: grid;
			grid-template-columns: minmax(0, 0.78fr) minmax(0, 2fr);
			column-gap: clamp(2rem, 4vw, 4rem);
			align-items: center;
		}
		.relato {
			grid-area: 1 / 1;
			margin: 0;
		}
		.toma {
			grid-area: 1 / 2;
		}
		.relato h2 {
			font-size: clamp(2.3rem, 3.6vw, 3.6rem);
		}
	}

	.toma {
		position: relative;
		aspect-ratio: 16 / 9;
		overflow: hidden;
		border-radius: 1rem;
		background: #2b2352;
		box-shadow: 0 1.5rem 3rem -1.5rem #000a;
	}

	.cierre {
		padding-top: 0.5rem;
		/* Sin colapso de márgenes: la comunidad no deja una franja negra antes del pie. */
		display: flow-root;
	}

	@media (max-width: 42.5rem) {
		.heroe-arte {
			top: 0.25rem;
			right: auto;
			left: 0.5rem;
			bottom: auto;
			width: 7.5rem;
			padding-bottom: 2.1rem;
		}
	}
</style>
