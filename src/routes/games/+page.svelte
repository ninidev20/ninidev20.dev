<script lang="ts">
	import Seo from '#lib/Seo.svelte';
	import Comunidad from '#lib/portada/Comunidad.svelte';
	import {
		CATEGORIAS,
		contarExperiencias,
		destinos,
		experiencias,
		filtrar,
		nombreCategoria,
		type Categoria
	} from '#lib/destinos.ts';

	let filtro: Categoria | 'todas' = $state('todas');
	const visibles = $derived(new Set(filtrar(experiencias, filtro).map((e) => e.id)));
	const opciones: (Categoria | 'todas')[] = ['todas', ...CATEGORIAS];
</script>

<Seo
	titulo="Juegos · NiniDev20"
	descripcion="Juegos de NiniDev20 para abrir en el navegador: construye, compite o ponte de acuerdo con tus amigos dentro de Myria."
/>

<!-- Directorio de juegos de NiniDev20, no el runtime de Myria: cada ficha abre su partida real en Myria. -->
<main class="juegos">
	<div class="bienvenida">
		<div class="cabeza">
			<nav class="migas" aria-label="Estás en">
				<a href={destinos.inicio.href}>Inicio</a> <span aria-hidden="true">/</span>
				<span aria-current="page">Juegos</span>
			</nav>
			<h1>Juega a tu manera.</h1>
			<p class="entrada">
				Construye, compite o ponte de acuerdo con tus amigos. Elige una experiencia y ábrela en
				Myria.
			</p>
			<div class="acciones">
				<a class="accion menta" href="#experiencias"
					>Ver las experiencias <span aria-hidden="true">↓</span></a
				>
				<a class="accion linea" href={destinos.myriaIslaUmbral.href} rel="external"
					>Probar Isla Umbral <span aria-hidden="true">↗</span></a
				>
			</div>
			<span class="adorno" aria-hidden="true">◇</span>
		</div>
	</div>

	<div class="papel">
		<section class="catalogo" id="experiencias" aria-labelledby="experiencias-titulo">
			<div class="encabezado">
				<h2 id="experiencias-titulo">Experiencias de Myria</h2>
				<p>Juegos cortos dentro de una plataforma común.</p>
			</div>

			<div class="filtros" role="group" aria-label="Filtrar por tipo">
				{#each opciones as o (o)}
					<button type="button" aria-pressed={filtro === o} onclick={() => (filtro = o)}>
						{o === 'todas' ? 'Todas' : nombreCategoria[o]}
					</button>
				{/each}
			</div>
			<p class="solo-lectores" role="status">{contarExperiencias(visibles.size)}</p>

			<ul>
				{#each experiencias as e (e.id)}
					<li hidden={!visibles.has(e.id)} data-categoria={e.categoria}>
						<article class="ficha">
							<div class="arte">
								<img src={e.ilustracion} alt="" width="800" height="380" loading="lazy" decoding="async" />
							</div>
							<div class="info">
								<p class="etiqueta">{e.etiqueta}</p>
								<h3>{e.nombre}</h3>
								<p>{e.resumen}</p>
								<div class="acciones">
									<a
										class="accion oscura"
										href={e.accion.href}
										rel={e.accion.externo ? 'external' : undefined}
										>{e.accion.texto}<span class="solo-lectores">: {e.nombre}</span>
										<span aria-hidden="true">↗</span></a
									>
								</div>
							</div>
						</article>
					</li>
				{/each}
			</ul>
			<p class="nota">
				Ilustraciones del catálogo. Las salas por enlace se crean dentro de cada experiencia.
			</p>
		</section>

		<Comunidad />
	</div>
</main>

<style>
	.bienvenida {
		background: radial-gradient(ellipse at 77% 48%, #214638 0%, #1b302d 46%, #101c24 86%);
		color: #f9f3ff;
	}

	.cabeza {
		position: relative;
		isolation: isolate;
		width: var(--ancho);
		margin-inline: auto;
		padding: 2.8rem 0 4.1rem;
	}

	.migas {
		font-size: 0.95rem;
		color: #dfcaff;
	}

	.migas a {
		color: #dfcaff;
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
	}

	.migas a:hover {
		color: #fff;
	}

	h1 {
		margin: 0.6rem 0 1.1rem;
		max-width: 14ch;
		font-family: var(--fuente-titulo);
		font-size: clamp(2.75rem, 6vw, 5.5rem);
		line-height: 0.98;
		letter-spacing: -0.06em;
	}

	.entrada {
		margin: 0;
		max-width: 49ch;
		color: #dad5e9;
		font-size: clamp(1.05rem, 2.2vw, 1.3rem);
		line-height: 1.43;
	}

	.cabeza .acciones {
		margin-top: 1.6rem;
	}

	.adorno {
		position: absolute;
		z-index: -1;
		top: 1%;
		right: 2%;
		font-size: 17.8rem;
		line-height: 1;
		color: #bcf2d23a;
	}

	.catalogo {
		width: var(--ancho);
		margin-inline: auto;
		padding: 3.9rem 0 3.75rem;
		scroll-margin-top: 1rem;
	}

	.encabezado {
		display: flex;
		align-items: end;
		justify-content: space-between;
		gap: 1.25rem;
		margin-bottom: 1.4rem;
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
	}

	.filtros {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-bottom: 1.4rem;
	}

	.filtros button {
		cursor: pointer;
		min-height: 2.75rem;
		padding: 0.5rem 0.8rem;
		border: 1px solid #d1cbd8;
		border-radius: 0.45rem;
		background: #fff;
		color: var(--tinta);
		font: inherit;
		font-weight: 700;
	}

	.filtros button[aria-pressed='true'] {
		background: #253f38;
		border-color: #253f38;
		color: #fff;
	}

	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 1.1rem;
	}

	li[hidden] {
		display: none;
	}

	.ficha {
		display: flex;
		flex-direction: column;
		height: 100%;
		border: 1px solid var(--linea-papel);
		border-radius: 0.95rem;
		overflow: hidden;
		background: #fff;
	}

	.arte {
		aspect-ratio: 2.45;
		overflow: hidden;
		background: #171126;
	}

	.arte img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.info {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		padding: 1.25rem 1.3rem 1.35rem;
	}

	.etiqueta {
		margin: 0;
		color: #5c4680;
		font-size: 0.78rem;
		font-weight: 700;
	}

	h3 {
		margin: 0.3rem 0 0;
		font-family: var(--fuente-titulo);
		font-size: 1.75rem;
		letter-spacing: -0.05em;
		line-height: 1.07;
	}

	.info p:not(.etiqueta) {
		margin: 0.55rem 0 0.9rem;
		color: var(--tinta-suave);
		font-size: 0.95rem;
		line-height: 1.55;
	}

	.info .acciones {
		margin-top: auto;
	}

	.nota {
		margin: 1rem 0 0;
		color: var(--tinta-suave);
		font-size: 0.82rem;
	}

	@media (max-width: 60rem) {
		ul {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 42.5rem) {
		.cabeza {
			padding: 1.6rem 0 2.6rem;
		}

		h1 {
			font-size: clamp(2.6rem, 12vw, 4rem);
		}

		.cabeza .acciones {
			gap: 0.5rem;
			margin-top: 1.1rem;
		}

		.adorno {
			top: 1.25rem;
			right: 0;
			font-size: 11rem;
			opacity: 0.45;
		}

		.catalogo {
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

		.filtros {
			gap: 0.4rem;
		}

		.filtros button {
			font-size: 0.85rem;
			padding: 0.4rem 0.6rem;
		}

		ul {
			grid-template-columns: 1fr;
			gap: 0.8rem;
		}
	}
</style>
