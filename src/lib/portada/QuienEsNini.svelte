<!--
	Quién es Nini: la mascota, que despierta aquí y se deja tocar, y la persona detrás. El texto sale
	de lo ya publicado en /acerca; si cambia allá, cambia aquí.
-->
<script lang="ts">
	import { destinos } from '#lib/destinos.ts';
	import NiniAnimada, { duracionDespertar } from './NiniAnimada.svelte';

	/*
	 * Nini despierta cuando la sección entra en pantalla, y otra vez con el mouse o un toque.
	 * Mientras despierta no se reinicia: tocar varias veces seguidas no la traba.
	 */
	let vuelta = $state(0);
	let despertando = false;
	let espera: ReturnType<typeof setTimeout> | undefined;

	function despertar() {
		if (despertando || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		vuelta += 1;
		despertando = true;
		espera = setTimeout(() => (despertando = false), duracionDespertar);
	}

	function alEntrar(marco: HTMLElement) {
		const vigia = new IntersectionObserver(
			([e]) => {
				if (!e.isIntersecting) return;
				vigia.disconnect();
				despertar();
			},
			{ threshold: 0.4 }
		);
		vigia.observe(marco);
		return () => {
			vigia.disconnect();
			clearTimeout(espera);
		};
	}

	function despertarOtraVez(e: PointerEvent) {
		if (e.type === 'pointerenter' && e.pointerType !== 'mouse') return;
		despertar();
	}
</script>

<section class="capitulo quien" id="quien-es" aria-labelledby="quien-titulo">
	<div class="dentro">
		<!-- Decorativa: el mouse o un toque solo repiten la animación. -->
		<div class="nini-viva" aria-hidden="true" onpointerenter={despertarOtraVez} onpointerdown={despertarOtraVez} {@attach alEntrar}>
			{#key vuelta}
				<NiniAnimada />
			{/key}
		</div>
		<div class="texto">
			<p class="consola" aria-hidden="true">&gt; whoami</p>
			<h2 id="quien-titulo">¿Quién es <em>Nini?</em></h2>
			<h3>Nini es la mascota</h3>
			<p>El robotito morado que se despierta cuando llegas. Es la cara de todo lo que hacemos aquí.</p>
			<h3>Y yo soy NiniDev20</h3>
			<p>
				Hago estos juegos y herramientas desde Panamá. Creé este lugar porque quería una comunidad con
				la que hablar de lo que de verdad me emociona: lo último en IA, el agente que armé anoche, la
				librería que me ahorró horas.
			</p>
			<p class="creo">
				Creo en un futuro donde todo el software es abierto y nadie se queda fuera por tener una
				computadora lenta.
			</p>
			<a href={destinos.acerca.href}>Conoce mi historia <span aria-hidden="true">→</span></a>
		</div>
	</div>
</section>

<style>
	section.quien.capitulo {
		--acento: #db94ff;
		padding: clamp(2rem, 5vw, 4.5rem) 0;
	}

	.dentro {
		display: grid;
		gap: 1.5rem clamp(2rem, 5vw, 5rem);
		align-items: center;
		width: var(--ancho);
		margin-inline: auto;
	}

	/* El logo de siempre, de cerca. Debajo queda sitio para su consola. */
	.nini-viva {
		--nini-ancho: 100%;
		position: relative;
		justify-self: center;
		width: min(68%, 24rem);
		padding-bottom: 2.75rem;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.texto > .consola {
		margin: 0 0 0.4rem;
		color: #69faff;
	}

	h3 {
		margin: 1.3rem 0 0.3rem;
		font-family: var(--fuente-titulo);
		font-size: 1.35rem;
		line-height: 1.2;
		letter-spacing: -0.02em;
	}

	.texto > p:not(.consola) {
		max-width: 38rem;
		margin: 0;
		color: #ece6f7;
		line-height: 1.6;
	}

	.texto > .creo:not(.consola) {
		margin-top: 0.9rem;
	}

	a {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 3.1rem;
		margin-top: 1.5rem;
		padding: 0.6rem 1.35rem;
		border-radius: 0.7rem;
		background: var(--acento);
		color: #14061c;
		font-weight: 700;
		text-decoration: none;
	}

	a:hover {
		filter: brightness(1.08);
		color: #14061c;
	}

	@media (min-width: 56rem) {
		.dentro {
			grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
		}

		.nini-viva {
			width: min(100%, 24rem);
		}
	}
</style>
