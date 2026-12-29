<script lang="ts">
	import Seo from '#lib/Seo.svelte';
	import { destinos } from '#lib/destinos.ts';
	import Emblema from '#lib/essia/Emblema.svelte';
	import Glifo from '#lib/essia/Glifo.svelte';
	import { horizonte, principios } from '#lib/essia/instrumentos.ts';
	import Comunidad from '#lib/portada/Comunidad.svelte';
	import EidosVivo from '#lib/vitrinas/eidos/EidosVivo.svelte';
	import KinetraVivo from '#lib/vitrinas/kinetra/KinetraVivo.svelte';
</script>

<Seo
	titulo="ESSIA · Las herramientas creativas de NiniDev20"
	descripcion="ESSIA, la esencia de crear: herramientas abiertas para usar en tu navegador y sin cuenta. Diseña páginas con Eidos y anima personajes con Kinetra."
	vista={{ ruta: '/essia-og.png', tipo: 'image/png', alt: 'Emblema de ESSIA junto al lema «La esencia de crear»' }}
/>

<!-- Las herramientas de NiniDev20, hermana de /recreo/: primero lo que ya se usa, después lo que viene. -->
<main class="essia">
	<div class="ancho">
		<nav class="migas" aria-label="Estás en">
			<a href={destinos.inicio.href}>Inicio</a> <span aria-hidden="true">/</span>
			<span aria-current="page">ESSIA</span>
		</nav>

		<header class="cabeza">
			<div>
				<h1>ESSIA<em>, la esencia de crear.</em></h1>
				<p class="entrada">Las herramientas creativas de NiniDev20. Se abren en tu navegador, sin cuenta y con el código a la vista.</p>
				<p class="ir">
					<a class="boton principal" href="#eidos">Diseñar una página</a>
					<a class="boton" href="#kinetra">Animar un personaje</a>
				</p>
			</div>
			<div class="emblema"><Emblema /></div>
		</header>

		<section id="eidos" aria-labelledby="eidos-titulo">
			<div class="ficha">
				<div>
					<h2 id="eidos-titulo">Eidos</h2>
					<p>Arma tu página bloque a bloque, directo en el lienzo, y llévate el código en HTML o Svelte.</p>
				</div>
				<a class="boton principal" href={destinos.eidos.href} rel="external">Abrir Eidos</a>
			</div>
			<EidosVivo />
		</section>

		<section id="kinetra" aria-labelledby="kinetra-titulo">
			<div class="ficha">
				<div>
					<h2 id="kinetra-titulo">Kinetra</h2>
					<p>Articula un personaje 2D y míralo moverse sin dibujar cada fotograma. Exporta PNG, GIF o tu proyecto editable.</p>
				</div>
				<a class="boton principal" href={destinos.kinetra.href} rel="external">Abrir Kinetra</a>
			</div>
			<KinetraVivo />
		</section>

		<section aria-labelledby="horizonte-titulo">
			<h2 id="horizonte-titulo">En el horizonte</h2>
			<p class="entrada">Tienen nombre y propósito, pero todavía no se han empezado.</p>
			<ul class="rejilla cuatro">
				{#each horizonte as i (i.id)}
					<li>
						<Glifo id={i.id} size={56} />
						<h3>{i.nombre}</h3>
						<p>{i.para}</p>
					</li>
				{/each}
			</ul>
		</section>

		<section aria-labelledby="principios-titulo">
			<h2 id="principios-titulo">Cómo las hacemos</h2>
			<ul class="rejilla tres">
				{#each principios as p (p.titulo)}
					<li>
						<h3>{p.titulo}</h3>
						<p>{p.texto}</p>
					</li>
				{/each}
			</ul>
		</section>
	</div>

	<Comunidad />
</main>

<style>
	.essia {
		background: #171123;
		color: #f6f3fa;
	}
	.ancho {
		width: var(--ancho);
		margin-inline: auto;
		padding: 1.25rem 0 clamp(3rem, 7vw, 5rem);
	}
	.migas {
		font-size: 0.9rem;
		color: #bfbbcb;
	}
	.migas a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		color: #dfcaff;
	}
	.cabeza {
		display: grid;
		align-items: center;
		gap: 1rem 3rem;
	}
	h1,
	h2,
	h3 {
		font-family: var(--fuente-titulo);
		letter-spacing: -0.03em;
	}
	h1 {
		margin: 0.8rem 0;
		font-size: clamp(2.5rem, 6.6vw, 5rem);
		line-height: 0.98;
		letter-spacing: -0.06em;
		text-wrap: balance;
	}
	h1 em {
		color: #c49bff;
		font-style: normal;
	}
	h2 {
		margin: 0;
		font-size: clamp(1.9rem, 4.5vw, 3rem);
		line-height: 1.05;
	}
	h3 {
		margin: 0;
		font-size: 1.35rem;
		line-height: 1.15;
	}
	p {
		margin: 0;
		color: #cfc9dc;
	}
	.entrada {
		max-width: 46ch;
		font-size: clamp(1.02rem, 2vw, 1.15rem);
	}
	.ir {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin-top: 1.5rem;
	}
	.boton {
		border-radius: 0.7rem;
	}
	.boton.principal {
		border-color: transparent;
		background: #db94ff;
		color: #14061c;
	}
	.boton.principal:hover {
		background: #e6b0ff;
	}
	.emblema {
		width: min(17rem, 62vw);
		margin-inline: auto;
	}
	section {
		margin-top: clamp(3rem, 7vw, 5.5rem);
		scroll-margin-top: 1rem;
	}
	.ficha {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		justify-content: space-between;
		gap: 1rem 2rem;
		margin-bottom: 1.5rem;
	}
	.ficha > div {
		flex: 1 1 20rem;
		max-width: 38rem;
	}
	.ficha p {
		margin-top: 0.5rem;
	}
	section > .entrada {
		margin-top: 0.5rem;
	}
	.rejilla {
		display: grid;
		gap: 1rem;
		margin: 1.5rem 0 0;
		padding: 0;
		list-style: none;
	}
	.rejilla li {
		display: grid;
		align-content: start;
		gap: 0.5rem;
		padding: 1.25rem;
		border: 1px solid #ffffff1f;
		border-radius: 1rem;
		background: #21182f;
	}
	@media (min-width: 36rem) {
		.cuatro {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (min-width: 56rem) {
		.cabeza {
			grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr);
		}
		.emblema {
			width: min(22rem, 100%);
		}
		.cuatro {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
		.tres {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
</style>
