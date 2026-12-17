<script lang="ts">
	import Seo from '#lib/Seo.svelte';
	import Comunidad from '#lib/portada/Comunidad.svelte';
	import TarjetaDestacado from '#lib/portada/TarjetaDestacado.svelte';
	import { destacados, destinos } from '#lib/destinos.ts';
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
			<div class="heroe-arte" aria-hidden="true">
				<span class="orbita o1"></span>
				<span class="orbita o2"></span>
				<span class="orbita o3"></span>
				<span class="cruz arriba">+</span>
				<span class="cruz abajo">+</span>
				<img
					src="/brand/nini-480.webp"
					srcset="/brand/nini-480.webp 480w, /brand/nini-960.webp 960w"
					sizes="(max-width: 42.5rem) 60vw, 32vw"
					width="480"
					height="480"
					alt=""
					fetchpriority="high"
				/>
				<small>FIG. 01 / NINI</small>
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

	.heroe-arte {
		position: relative;
		isolation: isolate;
		aspect-ratio: 1.19;
		display: grid;
		place-items: center;
		overflow: hidden;
		border: 1px solid #554171;
		border-radius: 1.1rem;
		background: radial-gradient(ellipse at 56% 48%, #472b72, #261b43 58%, #18142a 89%);
	}

	.heroe-arte::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -2;
		background-image:
			linear-gradient(#b08bea14 1px, transparent 1px),
			linear-gradient(90deg, #b08bea14 1px, transparent 1px);
		background-size: 27px 27px;
		mask-image: radial-gradient(ellipse, #000 45%, transparent 96%);
	}

	.heroe-arte img {
		width: 62%;
		height: auto;
		border-radius: 50%;
		mix-blend-mode: screen;
	}

	.orbita {
		position: absolute;
		z-index: -1;
		width: 88%;
		height: 38%;
		border: 1px solid #d0a1f46b;
		border-radius: 50%;
		transform: rotate(-25deg);
	}

	.o2 {
		width: 92%;
		height: 61%;
		transform: rotate(25deg);
		border-color: #d0a1f438;
	}

	.o3 {
		width: 58%;
		height: 72%;
		transform: rotate(40deg);
		border-color: #d0a1f43c;
	}

	.cruz {
		position: absolute;
		color: #c49eee;
		font-size: 1.25rem;
	}

	.arriba {
		top: 9%;
		left: 10%;
	}

	.abajo {
		right: 9%;
		bottom: 10%;
	}

	.heroe-arte small {
		position: absolute;
		top: 0.9rem;
		right: 1rem;
		color: #d3baf6;
		font: 600 0.65rem/1.2 var(--fuente-codigo);
		letter-spacing: 0.08em;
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
			aspect-ratio: 1.66;
			max-height: 14.5rem;
		}

		.heroe-arte img {
			width: auto;
			height: 82%;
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
