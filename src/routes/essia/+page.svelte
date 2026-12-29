<script lang="ts">
	import Seo from '#lib/Seo.svelte';
	import { destinos } from '#lib/destinos.ts';
	import Emblema from '#lib/essia/Emblema.svelte';
	import Glifo from '#lib/essia/Glifo.svelte';
	import { horizonte, principios } from '#lib/essia/instrumentos.ts';
	import Cabecera, { type Escena } from '#lib/portada/Cabecera.svelte';
	import Comunidad from '#lib/portada/Comunidad.svelte';
	import EidosVivo from '#lib/vitrinas/eidos/EidosVivo.svelte';
	import KinetraVivo from '#lib/vitrinas/kinetra/KinetraVivo.svelte';

	const escenas: Escena[] = [
		{
			imagen: 'essia-taller',
			alt: 'El creador de NiniDev20 dibuja en su tableta una isla flotante con una casita, y Nini la hace salir de la pantalla',
			nombre: 'El taller de creación',
			titulo: 'ESSIA',
			realce: ', la esencia de crear.',
			texto: 'Las herramientas creativas de NiniDev20. Se abren en tu navegador, sin cuenta y con el código a la vista.',
			acciones: [
				{ texto: 'Diseñar una página', href: '#eidos' },
				{ texto: 'Animar un personaje', href: '#kinetra' }
			]
		},
		{
			imagen: 'essia-zorro',
			alt: 'Un zorrito turquesa salta fuera de una mesa de animación donde están dibujados sus pasos, mientras Nini lo rodea con su anillo de luz',
			nombre: 'El zorrito cobrando vida',
			titulo: 'Dale vida ',
			realce: 'con Kinetra.',
			texto: 'Articula tu personaje y míralo moverse sin dibujar cada fotograma.',
			acciones: [{ texto: 'Abrir Kinetra', ...destinos.kinetra }]
		},
		{
			imagen: 'essia-infinito',
			alt: 'El creador de NiniDev20 dibuja un infinito de luz en el aire, en un observatorio abierto al cielo, con Nini y figuras de cristal flotando',
			nombre: 'El infinito de la creatividad',
			titulo: 'Tu idea ',
			realce: 'no tiene bordes.',
			texto: 'Con Eidos armas tu página directo en el lienzo y te llevas el código.',
			acciones: [{ texto: 'Abrir Eidos', ...destinos.eidos }]
		}
	];
</script>

<Seo
	titulo="ESSIA · Las herramientas creativas de NiniDev20"
	descripcion="ESSIA, la esencia de crear: herramientas abiertas para usar en tu navegador y sin cuenta. Diseña páginas con Eidos y anima personajes con Kinetra."
	vista={{ ruta: '/essia-og.png', tipo: 'image/png', alt: 'Emblema de ESSIA junto al lema «La esencia de crear»' }}
/>

<!-- Las herramientas de NiniDev20, hermana de /recreo/: primero lo que ya se usa, después lo que viene. -->
<main class="essia">
	<Cabecera seccion="ESSIA" {escenas}>{#snippet emblema()}<Emblema />{/snippet}</Cabecera>

	<div class="ancho">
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
		padding: 0 0 clamp(3rem, 7vw, 5rem);
	}
	h2,
	h3 {
		font-family: var(--fuente-titulo);
		letter-spacing: -0.03em;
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
	section {
		margin-top: clamp(3rem, 7vw, 5.5rem);
		scroll-margin-top: 1rem;
	}
	.ancho > section:first-child {
		margin-top: clamp(1.5rem, 4vw, 3rem);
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
		.cuatro {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
		.tres {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
</style>
