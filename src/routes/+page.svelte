<script lang="ts">
	import Seo from '#lib/Seo.svelte';
	import Comunidad from '#lib/portada/Comunidad.svelte';
	import NiniAnimada, { duracionDespertar } from '#lib/portada/NiniAnimada.svelte';
	import Vitrina from '#lib/vitrinas/Vitrina.svelte';
	import EidosVivo from '#lib/vitrinas/eidos/EidosVivo.svelte';
	import KinetraVivo from '#lib/vitrinas/kinetra/KinetraVivo.svelte';
	import Tarjetas from '#lib/despertar/Tarjetas.svelte';
	import { fijarPista } from '#lib/vitrinas/pista.ts';
	import { destinos, experiencias } from '#lib/destinos.ts';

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
	titulo="NiniDev20 · Laboratorio open source"
	descripcion="NiniDev20 es un laboratorio open source: herramientas para crear y juegos para compartir, hechos para abrirse en el navegador."
/>

<!--
	Portada «Despertar» (guion de Arais, 2026-12-17): una página editorial normal.
	Todo se lee y se navega desde el primer render; al bajar, cada proyecto
	demuestra una sola cosa y queda quieto en su estado final.
-->
<main class="portada" {@attach efectos}>
	<div class="bienvenida">
		<section class="heroe" aria-labelledby="titulo">
			<div class="heroe-texto">
				<p class="marbete"><span class="punto" aria-hidden="true"></span>Estudio independiente · Panamá</p>
				<h1 id="titulo">Crea cosas.<br /><em>Entra a mundos.</em></h1>
				<p class="entrada">Herramientas abiertas para crear. Mundos y juegos de navegador para compartir.</p>
				<div class="acciones">
					<a class="boton relleno" href={destinos.herramientas.href} rel="external">Explorar herramientas</a>
					<a class="boton" href={destinos.juegos.href}>Ver juegos <span aria-hidden="true">→</span></a>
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

	<section class="capitulo myria" id="myria" aria-labelledby="myria-titulo">
		<div class="dentro">
			<div class="relato">
				<p class="marbete">01 / Jugar · Myria</p>
				<h2 id="myria-titulo">Un mundo <em>por bloques.</em></h2>
				<p>Explora Isla Umbral, construye y prueba las experiencias de Myria con tus amigos.</p>
				<div class="acciones">
					<a class="boton" href={destinos.myriaIslaUmbral.href} rel="external"
						>Entrar a Isla Umbral <span aria-hidden="true">→</span></a
					>
				</div>
			</div>
		</div>
		<div class="escenario pista-myria" data-pista {@attach fijarPista}>
			<div class="fijo">
			<Vitrina
				clase="vitrina-myria"
				proporcion=""
				desborde
				etiqueta="Myria en 3D: Isla Umbral, el Buscaminas cooperativo, la pista de Vuelta al Faro y una casa que se construye"
				necesita3d
				cargar={() => import('#lib/vitrinas/myria/escena.ts').then((m) => m.default)}
			>
				{#snippet poster()}
					<picture>
						<source media="(max-width: 42.5rem)" srcset="/vitrinas/myria/poster-alto.webp" width="640" height="800" />
						<img src="/vitrinas/myria/poster.webp" alt="" width="1280" height="720" loading="lazy" decoding="async" />
					</picture>
				{/snippet}
			</Vitrina>
			</div>
		</div>
	</section>

	<section class="capitulo essia" id="crear" aria-labelledby="essia-titulo">
		<div class="dentro">
			<div class="relato">
				<p class="marbete">02 / Crear · ESSIA / Eidos</p>
				<h2 id="essia-titulo">Del primer trazo <em>a tu página.</em></h2>
				<p>
					ESSIA reúne herramientas creativas abiertas. En Eidos armas tu página bloque a bloque,
					directamente en el lienzo.
				</p>
				<div class="acciones">
					<a class="boton" href={destinos.eidos.href} rel="external"
						>Abrir Eidos <span aria-hidden="true">→</span></a
					>
					<a class="enlace" href={destinos.herramientas.href} rel="external"
						>Conocer ESSIA <span aria-hidden="true">→</span></a
					>
				</div>
			</div>
		</div>
		<div class="escenario pista-eidos" data-pista {@attach fijarPista}>
			<div class="fijo"><EidosVivo /></div>
		</div>
	</section>

	<section class="capitulo kinetra" id="kinetra" aria-labelledby="kinetra-titulo">
		<div class="dentro">
			<div class="relato">
				<p class="marbete">03 / Animar · ESSIA / Kinetra</p>
				<h2 id="kinetra-titulo">Tu dibujo <em>da el primer paso.</em></h2>
				<p>Articula un personaje 2D y prueba cómo se mueve, sin dibujar de nuevo cada fotograma.</p>
				<div class="acciones">
					<a class="boton" href={destinos.kinetra.href} rel="external"
						>Abrir Kinetra <span aria-hidden="true">→</span></a
					>
				</div>
			</div>
		</div>
		<div class="escenario pista-kinetra" data-pista {@attach fijarPista}>
			<div class="fijo"><KinetraVivo /></div>
		</div>
	</section>

	<section class="capitulo juegos" id="juegos" aria-labelledby="juegos-titulo">
		<div class="dentro una">
			<p class="marbete">04 / Catálogo · Juegos</p>
			<h2 id="juegos-titulo">¿Qué jugamos <em>hoy?</em></h2>
			<p>Construcción, estrategia o carreras. Elige una experiencia y entra directo a su ficha.</p>
			<Tarjetas lista={experiencias} />
			<div class="acciones">
				<a class="boton relleno" href={destinos.juegos.href}
					>Ver todos los juegos <span aria-hidden="true">→</span></a
				>
			</div>
		</div>
	</section>

	<div class="cierre">
		<Comunidad />
	</div>
</main>

<style>
	/* Colores del guion: cada capítulo trae su fondo y su acento. */
	.portada {
		--base: #101016;
		--texto-d: #f6f3fa;
		--suave-d: #bfbbcb;
		--acento: #c49bff;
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

	/* Las vitrinas pasan por la pantalla en 3D (efectos.ts las inclina al bajar). */
	.escenario:global(.en-3d) {
		perspective: 1400px;
		perspective-origin: 50% 0%;
	}

	.bienvenida {
		/* Las órbitas de Nini pueden asomarse por los lados: sin barra horizontal. */
		overflow-x: clip;
		background: radial-gradient(ellipse at 78% 40%, #2a1b48 0%, #18132a 32%, var(--base) 66%);
	}

	.heroe,
	.dentro {
		width: var(--ancho);
		margin-inline: auto;
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		align-items: center;
		gap: clamp(1.25rem, 5vw, 4.9rem);
	}

	.heroe {
		grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
		padding: clamp(2.2rem, 7vw, 6rem) 0;
		min-height: min(36rem, 80vh);
	}

	.dentro.una {
		display: block;
	}

	.marbete {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		margin: 0;
		color: var(--acento);
		font: 600 0.72rem/1.45 var(--fuente-codigo);
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}

	.punto {
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
		background: var(--acento);
	}

	h1,
	h2 {
		margin: 0.85rem 0;
		font-family: var(--fuente-titulo);
		font-weight: 700;
		line-height: 1.02;
		letter-spacing: -0.06em;
		text-wrap: balance;
	}

	h1 {
		font-size: clamp(2.75rem, 7vw, 6.25rem);
	}

	h2 {
		font-size: clamp(2.3rem, 5.1vw, 4.5rem);
	}

	h1 em,
	h2 em {
		color: var(--acento);
		font-style: normal;
	}

	/* La única animación del título: la línea de acento sube 7 px, sin esconder nada. */
	h1 em {
		display: inline-block;
	}

	@media (prefers-reduced-motion: no-preference) {
		h1 em {
			animation: acento 420ms cubic-bezier(0.2, 0.75, 0.25, 1) both;
		}
	}

	@keyframes acento {
		from {
			opacity: 0.85;
			transform: translateY(7px);
		}
	}

	.relato > p:not(.marbete),
	.una > p:not(.marbete),
	.entrada {
		max-width: 40ch;
		margin: 1rem 0 1.5rem;
		color: var(--suave-d);
		line-height: 1.55;
	}

	.entrada {
		font-size: clamp(1.05rem, 2vw, 1.2rem);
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

	.boton.relleno {
		background: var(--acento);
		border-color: transparent;
		color: #171122;
	}

	.boton.relleno:hover {
		filter: brightness(1.08);
		color: #171122;
	}

	.portada .enlace {
		font-weight: 600;
	}

	.portada :focus-visible {
		outline-color: #fff;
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


	.capitulo {
		padding: clamp(2.8rem, 7vw, 6.25rem) 0;
		border-top: 1px solid #ffffff2d;
		/* El ancla deja ver el rótulo bajo la barra. */
		scroll-margin-top: 0;
	}

	.myria {
		--acento: #91edbf;
		background: #10231f;
	}

	.escenario {
		width: var(--ancho);
		margin: clamp(1.5rem, 4vw, 2.75rem) auto 0;
	}

	/*
	 * Pista: la vitrina se queda fija en el centro de la pantalla mientras bajas, y su demo
	 * avanza con lo que recorres. Así lo importante pasa con la vitrina entera a la vista.
	 */
	@media (prefers-reduced-motion: no-preference) {
		/* Espacio que recorres con la vitrina fija (dentro de la caja, no como relleno: el sticky
		   solo se mueve dentro del contenido de su padre). */
		.escenario[data-pista]::after {
			content: '';
			display: block;
			height: var(--recorrido);
		}
		.fijo {
			position: sticky;
			top: var(--tope-fijo, 12svh);
		}
		.pista-myria {
			--recorrido: 120svh;
		}
		.pista-eidos {
			--recorrido: 170svh;
		}
		.pista-kinetra {
			--recorrido: 130svh;
		}
	}

	/* Cielo de atardecer de Isla Umbral detrás de las islas (la escena se dibuja transparente). */
	.escenario :global(.vitrina-myria) {
		aspect-ratio: 16 / 9;
		background: linear-gradient(180deg, #7f72c6 0%, #c9a6cf 52%, #f2c4ae 100%);
		box-shadow: 0 1.5rem 3rem -1.5rem #000a;
	}

	.escenario :global(.vitrina-myria img) {
		object-fit: cover;
	}

	@media (max-width: 42.5rem) {
		.escenario :global(.vitrina-myria) {
			aspect-ratio: 4 / 5;
		}
	}

	.essia {
		--acento: #c8adff;
		background: #1c1530;
	}

	.kinetra {
		--acento: #ffbf7d;
		background: #281b17;
	}

	.juegos {
		--acento: #c49bff;
		background: #171123;
	}

	.cierre {
		background: #171123;
		padding-top: 0.5rem;		/* Sin colapso de márgenes: la comunidad no deja una franja negra antes del pie. */
		display: flow-root;
	}

	@media (max-width: 42.5rem) {
		.heroe,
		.dentro {
			grid-template-columns: minmax(0, 1fr);
		}

		.heroe {
			min-height: 0;
			padding: 2.2rem 0 1rem;
			gap: 1.25rem;
		}

		h1 {
			font-size: clamp(2.5rem, 12.5vw, 4rem);
		}

		.heroe-arte {
			aspect-ratio: 1.2;
			max-height: 17rem;
			--consola: 2.6rem;
			--nini-ancho: auto;
			--nini-alto: 92%;
		}
	}
</style>
