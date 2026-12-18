<script lang="ts">
	import Seo from '#lib/Seo.svelte';
	import Comunidad from '#lib/portada/Comunidad.svelte';
	import NiniAnimada, { duracionDespertar } from '#lib/portada/NiniAnimada.svelte';
	import Vitrina from '#lib/vitrinas/Vitrina.svelte';
	import EidosVivo from '#lib/vitrinas/eidos/EidosVivo.svelte';
	import KinetraVivo from '#lib/vitrinas/kinetra/KinetraVivo.svelte';
	import Tarjetas from '#lib/despertar/Tarjetas.svelte';
	import { fijarPista } from '#lib/vitrinas/pista.ts';
	import Consola from '#lib/vitrinas/Consola.svelte';
	import IslaHeroe from '#lib/portada/IslaHeroe.svelte';
	import { control, TEMAS_BRUMA } from '#lib/vitrinas/control.svelte.ts';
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

	/** Controles de al lado de cada demo (también funcionan con teclado). */
	function cambiarColor() {
		control.eidos.tema = (control.eidos.tema + 1) % TEMAS_BRUMA.length;
		control.eidos.accion = `pagina.tema('${TEMAS_BRUMA[control.eidos.tema].nombre}')`;
	}

	function alternarZorro() {
		control.kinetra.forzado = control.kinetra.estado === 'correr' ? 'caminar' : 'correr';
		control.kinetra.estado = control.kinetra.forzado;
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
				<div class="isla"><IslaHeroe /></div>
				{#key vuelta}
					<NiniAnimada />
				{/key}
			</div>
		</section>
	</div>

	<section class="capitulo myria" id="myria" aria-labelledby="myria-titulo">
		<div class="escenario pista-myria" data-pista {@attach fijarPista}>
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
				<Consola
					codigo="isla.girar({control.myria.giro}°)"
					boton="Girar la isla"
					nota="o arrástrala"
					accion={() => (control.myria.pedidos += 1)}
				/>
			</div>
		</div>
	</section>

	<section class="capitulo essia" id="crear" aria-labelledby="essia-titulo">
		<div class="escenario pista-eidos" data-pista {@attach fijarPista}>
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
			<div class="fijo">
				<EidosVivo />
				<Consola
					codigo={control.eidos.accion}
					boton="Cambiar color"
					nota="o toca un bloque"
					accion={cambiarColor}
				/>
			</div>
		</div>
	</section>

	<section class="capitulo kinetra" id="kinetra" aria-labelledby="kinetra-titulo">
		<div class="escenario pista-kinetra" data-pista {@attach fijarPista}>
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
			<div class="fijo">
				<KinetraVivo />
				<Consola
					codigo="zorro.animar('{control.kinetra.estado}', '{control.kinetra.direccion}')"
					boton={control.kinetra.estado === 'correr' ? 'Que camine' : 'Que corra'}
					accion={alternarZorro}
				/>
			</div>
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
		font: 600 0.78rem/1.45 var(--fuente-codigo);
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
			animation: acento 620ms var(--curva-nini) both;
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
		font-size: clamp(1.05rem, 1.6vw, 1.15rem);
		line-height: 1.6;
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
		--nini-ancho: 56%;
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
	/* Nini despierta flotando sobre una islita de Myria que se arma bloque a bloque. */
	.isla {
		position: absolute;
		z-index: -1;
		left: 50%;
		bottom: calc(var(--consola) + 0.4rem);
		width: 78%;
		translate: -50% 0;
		pointer-events: none;
	}
	.heroe-arte :global(.encendido) {
		translate: 0 -24%;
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


	/*
	 * Una sola base para toda la página: cada capítulo solo cambia el acento y un brillo suave de
	 * ese color que se funde con el siguiente (sin bordes ni cortes de fondo).
	 */
	.capitulo {
		--brillo: color-mix(in srgb, var(--acento) 13%, transparent);
		padding: var(--aire) 0;
		background: radial-gradient(70% 55% at 72% 50%, var(--brillo), transparent 72%);
		/* El ancla deja ver el rótulo bajo la barra. */
		scroll-margin-top: 0;
	}

	.myria {
		--acento: #91edbf;
	}

	.essia {
		--acento: #c8adff;
	}

	.kinetra {
		--acento: #ffbf7d;
	}

	.juegos {
		--acento: #c49bff;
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

	/*
	 * En pantalla ancha el texto del capítulo va al lado de la demo y se queda fijo con ella:
	 * título, demo y control se ven juntos todo el tramo.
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
		.fijo {
			grid-area: 1 / 2;
		}
		.relato h2 {
			font-size: clamp(2.3rem, 3.6vw, 3.6rem);
		}
	}

	@media (min-width: 64rem) and (prefers-reduced-motion: no-preference) {
		.escenario[data-pista] {
			align-items: start;
		}
		.escenario[data-pista]::after {
			grid-area: 1 / 1 / 2 / 3;
			height: calc(var(--alto-fijo, 0px) + var(--recorrido));
		}
		.escenario[data-pista] .relato {
			position: sticky;
			top: var(--tope-fijo, 12svh);
			min-height: var(--alto-fijo, auto);
			display: flex;
			flex-direction: column;
			justify-content: center;
		}
	}

	/* Cielo de atardecer de Isla Umbral detrás de las islas (la escena se dibuja transparente). */
	.escenario :global(.vitrina-myria) {
		aspect-ratio: 16 / 9;
		background: linear-gradient(180deg, #7f72c6 0%, #c9a6cf 52%, #f2c4ae 100%);
		box-shadow: 0 1.5rem 3rem -1.5rem #000a;
	}

	/* La isla se gira arrastrando de lado; bajar con el dedo sigue moviendo la página. */
	.escenario :global(.vitrina-myria.viva) {
		cursor: grab;
		touch-action: pan-y;
	}

	.escenario :global(.vitrina-myria.arrastrando) {
		cursor: grabbing;
	}

	.escenario :global(.vitrina-myria img) {
		object-fit: cover;
	}

	/* El control de cada demo aparece cuando la demo está viva (antes no tendría qué mover). */
	.fijo:has(:global(.vitrina:not(.viva))) :global(.consola button),
	.fijo:has(:global(.kinetra-vivo:not(.viva))) :global(.consola button),
	.fijo:has(:global(.vitrina:not(.viva))) :global(.consola small),
	.fijo:has(:global(.kinetra-vivo:not(.viva))) :global(.consola small) {
		visibility: hidden;
	}

	@media (max-width: 42.5rem) {
		.escenario :global(.vitrina-myria) {
			aspect-ratio: 4 / 5;
		}
	}

	.cierre {
		padding-top: 0.5rem;
		/* Sin colapso de márgenes: la comunidad no deja una franja negra antes del pie. */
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
			--nini-alto: 60%;
		}
	}
</style>
