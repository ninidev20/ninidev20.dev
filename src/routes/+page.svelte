<script lang="ts">
	import Seo from '#lib/Seo.svelte';
	import Comunidad from '#lib/portada/Comunidad.svelte';
	import NiniAnimada, { duracionDespertar } from '#lib/portada/NiniAnimada.svelte';
	import TarjetaDestacado from '#lib/portada/TarjetaDestacado.svelte';
	import { destacados, destinos } from '#lib/destinos.ts';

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

	function despertarOtraVez(e: PointerEvent) {
		if (e.type === 'pointerenter' && e.pointerType !== 'mouse') return;
		if (despertando || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		vuelta += 1;
		esperarDespertar();
	}
</script>

<Seo
	titulo="NiniDev20 · Laboratorio open source"
	descripcion="NiniDev20 es un laboratorio open source: herramientas para crear y juegos para compartir, hechos para abrirse en el navegador."
/>

<!-- Portada por intenciones (paquete de Arais, 2026-12-16): crear o jugar, y luego la comunidad. -->
<main class="portada">
	<div class="bienvenida">
		<section class="heroe" aria-labelledby="titulo">
			<div class="heroe-texto">
				<p class="ojo">Laboratorio open source</p>
				<h1 id="titulo">Crea cosas.<br />Entra a mundos.</h1>
				<p class="entrada">
					Herramientas para crear y juegos para compartir, hechos para abrirse en el navegador.
				</p>
				<div class="acciones">
					<a class="accion lila" href={destinos.herramientas.href} rel="external"
						>Explorar herramientas <span aria-hidden="true">→</span></a
					>
					<a class="accion linea" href={destinos.juegos.href}
						>Explorar juegos <span aria-hidden="true">→</span></a
					>
				</div>
			</div>
			<!-- Decorativa: el mouse o un toque solo repiten la animación. -->
			<div
				class="heroe-arte"
				aria-hidden="true"
				onpointerenter={despertarOtraVez}
				onpointerdown={despertarOtraVez}
			>
				<span class="orbita o1"></span>
				<span class="orbita o2"></span>
				<span class="orbita o3"></span>
				{#key vuelta}
					<NiniAnimada />
				{/key}
			</div>
		</section>
	</div>

	<div class="papel">
		<section class="puertas" aria-label="Dos formas de empezar">
			<a class="puerta crear" href={destinos.herramientas.href} rel="external">
				<span class="icono" aria-hidden="true">✳</span>
				<span class="texto">
					<span class="etiqueta">Herramientas creativas</span>
					<span class="titulo">Crear con ESSIA</span>
					<span class="detalle">Diseña páginas con Eidos y anima personajes con Kinetra.</span>
				</span>
				<span class="flecha" aria-hidden="true">→</span>
			</a>
			<a class="puerta jugar" href={destinos.juegos.href}>
				<span class="icono" aria-hidden="true">◇</span>
				<span class="texto">
					<span class="etiqueta">Juegos y experiencias</span>
					<span class="titulo">Jugar con amigos</span>
					<span class="detalle">Entra a Myria y encuentra una partida para compartir.</span>
				</span>
				<span class="flecha" aria-hidden="true">→</span>
			</a>
		</section>

		<section class="destacados" aria-labelledby="destacados-titulo">
			<div class="encabezado">
				<h2 id="destacados-titulo">Ya puedes probar</h2>
				<p>Elige algo concreto y ábrelo desde aquí.</p>
			</div>
			<ul>
				{#each destacados as d (d.id)}
					<li><TarjetaDestacado {d} /></li>
				{/each}
			</ul>
		</section>

		<Comunidad />
	</div>
</main>

<style>
	.bienvenida {
		/* Las órbitas de Nini pueden asomarse por los lados: sin barra horizontal. */
		overflow-x: clip;
		background: radial-gradient(ellipse at 81% 22%, #2e2051 0%, #18142e 40%, var(--noche) 77%);
		color: #fbf7ff;
	}

	.heroe {
		width: var(--ancho);
		margin-inline: auto;
		display: grid;
		grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
		gap: 3.25rem;
		align-items: center;
		padding: 4.25rem 0 5.75rem;
	}

	.ojo {
		color: #dfcaff;
	}

	h1 {
		margin: 1.1rem 0 1.3rem;
		font-family: var(--fuente-titulo);
		font-size: clamp(2.75rem, 6vw, 6rem);
		line-height: 0.98;
		letter-spacing: -0.06em;
	}

	.entrada {
		margin: 0;
		max-width: 46ch;
		color: #dad5e9;
		font-size: clamp(1.05rem, 2.2vw, 1.3rem);
		line-height: 1.45;
	}

	.heroe .acciones {
		margin-top: 1.6rem;
	}

	/* Nini sin recuadro: flota en la bienvenida con su brillo y sus órbitas. */
	.heroe-arte {
		position: relative;
		isolation: isolate;
		aspect-ratio: 1;
		display: grid;
		/* Fila con alto definido: así Nini puede medirse en % del arte. */
		grid-template-rows: minmax(0, 1fr);
		place-items: center;
		--consola: 2.75rem;
		padding-bottom: var(--consola);
		--nini-ancho: 82%;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.heroe-arte::before {
		content: '';
		position: absolute;
		inset: -12%;
		z-index: -2;
		translate: 0 calc(var(--consola, 2.75rem) / -2);
		border-radius: 50%;
		background: radial-gradient(circle, #4b2d7a 0%, #2a1d4a80 38%, transparent 68%);
		pointer-events: none;
	}

	.orbita {
		position: absolute;
		z-index: -1;
		/* Centradas sobre Nini (la consola ocupa el espacio de abajo). */
		translate: 0 calc(var(--consola, 2.75rem) / -2);
		width: 98%;
		height: 42%;
		border: 1px solid #d0a1f46b;
		border-radius: 50%;
		--giro: -25deg;
		transform: rotate(var(--giro));
		pointer-events: none;
	}

	/* Un píxel viaja en cada órbita, como los de Nini. */
	.orbita::after {
		content: '';
		position: absolute;
		top: -4px;
		left: calc(50% - 4px);
		width: 8px;
		height: 8px;
		border-radius: 2px;
		background: #f1c75b;
		box-shadow: 0 0 10px #f1c75b99;
	}

	.o2 {
		width: 104%;
		height: 64%;
		--giro: 25deg;
		transform: rotate(var(--giro));
		border-color: #d0a1f438;
	}

	.o2::after {
		background: #4fd1c5;
		box-shadow: 0 0 10px #4fd1c599;
	}

	.o3 {
		width: 64%;
		height: 80%;
		--giro: 40deg;
		transform: rotate(var(--giro));
		border-color: #d0a1f43c;
	}

	.o3::after {
		background: #ff8a7a;
		box-shadow: 0 0 10px #ff8a7a99;
	}

	@media (prefers-reduced-motion: no-preference) {
		.orbita {
			animation: orbitar 38s linear infinite;
		}

		.o2 {
			animation-duration: 52s;
			animation-direction: reverse;
		}

		.o3 {
			animation-duration: 30s;
		}
	}

	@keyframes orbitar {
		from {
			transform: rotate(var(--giro));
		}
		to {
			transform: rotate(calc(var(--giro) + 360deg));
		}
	}

	.papel {
		/* Sin colapso de márgenes: las puertas suben sobre la bienvenida, como en la maqueta. */
		display: flow-root;
		padding-bottom: 0.5rem;
	}

	.puertas {
		position: relative;
		width: var(--ancho);
		margin: -2.25rem auto 0;
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
	}

	.puerta {
		display: grid;
		grid-template-columns: 3.5rem 1fr 2rem;
		align-items: center;
		gap: 1rem;
		padding: 1.4rem 1.5rem;
		border: 1px solid #bda6e0;
		border-radius: 0.8rem;
		background: #e6dbf8;
		color: #221d33;
		text-decoration: none;
		transition: box-shadow 0.15s;
	}

	.puerta:hover {
		color: #221d33;
		box-shadow: 0 8px 22px #24174616;
	}

	.puerta:hover .titulo {
		text-decoration: underline;
		text-underline-offset: 0.18em;
	}

	.jugar {
		background: #d8eee6;
		border-color: #b2d7c7;
		color: #193b30;
	}

	.jugar:hover {
		color: #193b30;
	}

	.icono {
		width: 3.4rem;
		height: 3.4rem;
		display: grid;
		place-items: center;
		border-radius: 50%;
		background: #c8aff0;
		color: #35205d;
		font-size: 1.9rem;
		font-weight: 700;
	}

	.jugar .icono {
		background: #b4ddcb;
		color: #1d5848;
	}

	.texto {
		display: grid;
		gap: 0.25rem;
	}

	.etiqueta {
		font-size: 0.75rem;
		font-weight: 700;
		color: #54a;
	}

	.jugar .etiqueta {
		color: #24614f;
	}

	.titulo {
		font-family: var(--fuente-titulo);
		font-size: 1.75rem;
		letter-spacing: -0.05em;
		line-height: 1.05;
	}

	.detalle {
		font-size: 0.9rem;
		line-height: 1.35;
	}

	.flecha {
		font-size: 1.75rem;
	}

	.destacados {
		width: var(--ancho);
		margin-inline: auto;
		padding: 3.9rem 0 3.75rem;
	}

	.encabezado {
		display: flex;
		align-items: end;
		justify-content: space-between;
		gap: 1.25rem;
		margin-bottom: 1.5rem;
	}

	.encabezado h2 {
		margin: 0;
		font-family: var(--fuente-titulo);
		font-size: clamp(2rem, 4vw, 3rem);
		letter-spacing: -0.055em;
		line-height: 1.02;
	}

	.encabezado p {
		margin: 0;
		color: var(--tinta-suave);
		max-width: 44ch;
	}

	.destacados ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 1.1rem;
	}

	@media (max-width: 60rem) {
		.heroe {
			gap: 1.6rem;
		}

		.puerta {
			grid-template-columns: 2.5rem 1fr 1.25rem;
			gap: 0.75rem;
			padding: 1.25rem 1rem;
		}

		.icono {
			width: 2.5rem;
			height: 2.5rem;
			font-size: 1.6rem;
		}

		.titulo {
			font-size: 1.45rem;
		}

		.destacados ul {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 42.5rem) {
		.heroe {
			grid-template-columns: 1fr;
			padding: 2.5rem 0 3.25rem;
			gap: 1.5rem;
		}

		h1 {
			font-size: clamp(2.6rem, 12vw, 4rem);
		}

		.heroe .acciones {
			gap: 0.5rem;
			margin-top: 1.1rem;
		}

		.heroe-arte {
			aspect-ratio: 1.2;
			max-height: 19rem;
			--consola: 2.6rem;
			--nini-ancho: auto;
			--nini-alto: 92%;
		}

		.puertas {
			grid-template-columns: 1fr;
			margin-top: -1.5rem;
			gap: 0.65rem;
		}

		.puerta {
			padding: 0.95rem 0.8rem;
		}

		.detalle {
			font-size: 0.85rem;
		}

		.destacados {
			padding: 2.6rem 0;
		}

		.encabezado {
			display: block;
			margin-bottom: 1.1rem;
		}

		.encabezado p {
			margin-top: 0.5rem;
			font-size: 0.9rem;
		}

		.destacados ul {
			grid-template-columns: 1fr;
			gap: 0.8rem;
		}
	}
</style>
