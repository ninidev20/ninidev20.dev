<script lang="ts">
	import { onMount, tick } from 'svelte';
	import Seo from '#lib/Seo.svelte';
	import Cabecera, { type Escena } from '#lib/portada/Cabecera.svelte';
	import Comunidad from '#lib/portada/Comunidad.svelte';
	import EmblemaRecreo from '#lib/juegos/EmblemaRecreo.svelte';
	import Estante from '#lib/juegos/Estante.svelte';
	import { favoritosPrimero, recordar } from '#lib/gustos/mios.svelte.ts';
	import { juegos, nombresAbiertos, vienePronto } from '#lib/juegos.ts';
	import Tarjetas from '#lib/despertar/Tarjetas.svelte';
	import { animar, desplazamiento, movimientoReducido } from '#lib/despertar/movimiento.ts';
	import {
		CATEGORIAS,
		contarExperiencias,
		destinos,
		experiencias,
		filtrar,
		nombreCategoria,
		type Categoria
	} from '#lib/destinos.ts';

	const escenas: Escena[] = [
		{
			imagen: 'recreo-campana',
			alt: 'El creador de NiniDev20 corre por un camino de piedra detrás de Nini, bajo una campana enorme que cuelga de un cerezo; al fondo hay islas flotantes y una sala de juegos',
			nombre: 'La campana del recreo',
			titulo: 'Recreo',
			realce: ', la magia de divertirse.',
			texto: 'Los juegos de NiniDev20. Entras y ya estás jugando: sin instalar nada y sin cuenta.',
			acciones: [{ texto: 'Ver los juegos', href: '#juegos' }]
		},
		{
			imagen: 'recreo-heliara',
			alt: 'El creador de NiniDev20 derrapa en un kart dorado por una pista sobre el mar, con Nini volando a su lado',
			nombre: 'Carreras en Heliara',
			titulo: 'Derrapa ',
			realce: 'en Heliara.',
			texto: 'Rompe la piñata, suelta lo que te toque y que el de atrás se cuide.',
			acciones: [{ texto: 'Jugar Heliara', ...destinos.heliara }]
		},
		{
			imagen: 'recreo-noctara',
			alt: 'Un héroe de bufanda roja golpea con un martillo gigante a una horda de criaturas moradas en un bosque de noche, mientras Nini lo anima',
			nombre: 'Combate en Noctara',
			titulo: 'Aguanta la noche ',
			realce: 'en Noctara.',
			texto: 'Inventa tus hechizos, renace en otra raza y mira hasta qué ola llegas.',
			acciones: [{ texto: 'Jugar Noctara', ...destinos.noctara }]
		}
	];

	let filtro: Categoria | 'todas' = $state('todas');
	const visibles = $derived(new Set(filtrar(experiencias, filtro).map((e) => e.id)));
	const opciones: (Categoria | 'todas')[] = ['todas', ...CATEGORIAS];

	/* Sin JavaScript no hay filtro roto: solo la lista completa. El filtro aparece al cargar. */
	let conFiltro = $state(false);
	onMount(() => (conFiltro = true));

	/* Los favoritos salen primero al entrar. Al tocar una estrella nada se mueve: sería perder de vista el juego. */
	let estante = $state.raw(juegos);
	onMount(() => {
		const { favoritos } = recordar();
		if (favoritos.length) estante = favoritosPrimero(juegos, favoritos);
	});

	let mazo: HTMLUListElement | undefined = $state();

	/**
	 * Filtrar con FLIP: medir, cambiar, medir otra vez y deslizar cada tarjeta
	 * desde donde estaba (~240 ms). El orden y el foco no cambian.
	 */
	async function elegir(o: Categoria | 'todas') {
		if (o === filtro) return;
		const tarjetas = mazo ? [...mazo.querySelectorAll<HTMLElement>('[data-tarjeta]')] : [];
		const antes = new Map(
			tarjetas.filter((t) => !t.hidden).map((t) => [t, t.getBoundingClientRect()])
		);
		filtro = o;
		if (movimientoReducido() || !mazo) return;
		await tick();
		for (const t of tarjetas) {
			if (t.hidden) continue;
			for (const a of t.getAnimations()) a.cancel();
			const previo = antes.get(t);
			if (!previo) {
				animar(t, [{ opacity: 0.45 }, { opacity: 1 }], 200);
				continue;
			}
			const d = desplazamiento(previo, t.getBoundingClientRect());
			if (d) animar(t, [{ transform: `translate(${d.x}px, ${d.y}px)` }, { transform: 'none' }], 240);
		}
	}
</script>

<Seo
	titulo="Recreo · Los juegos de NiniDev20"
	descripcion="Recreo, los juegos de navegador de NiniDev20: {nombresAbiertos}."
	vista={{ ruta: '/recreo-og.jpg', tipo: 'image/jpeg', alt: 'Emblema de Recreo, una campana de mano con el botón de jugar, junto al lema «La magia de divertirse»' }}
/>

<!-- Todos los juegos (juegos.ts) y, debajo, las partidas que viven dentro de Myria. -->
<main class="juegos">
	<Cabecera seccion="Recreo" {escenas}>{#snippet emblema()}<EmblemaRecreo />{/snippet}</Cabecera>

	<section class="catalogo" id="juegos" aria-labelledby="titulo">
		<h2 class="dentro-de primero" id="titulo">¿Qué jugamos <em>hoy?</em></h2>
		<Estante lista={estante} />

		{#if !vienePronto('myria')}
			<h2 class="dentro-de">Dentro de Myria</h2>

			<div class="filtros" role="group" aria-label="Filtrar juegos" hidden={!conFiltro}>
				{#each opciones as o (o)}
					<button type="button" aria-pressed={filtro === o} onclick={() => elegir(o)}>
						{o === 'todas' ? 'Todos' : nombreCategoria[o]}
					</button>
				{/each}
			</div>
			<p class="recuento" aria-live="polite">{contarExperiencias(visibles.size)}</p>

			<Tarjetas lista={experiencias} visibles={conFiltro ? visibles : undefined} conResumen bind:mazo />
		{/if}
	</section>

	<div class="cierre">
		<Comunidad />
	</div>
</main>

<style>
	.juegos {
		background: #171123;
		color: #f6f3fa;
	}

	.catalogo {
		scroll-margin-top: 1rem;
		width: var(--ancho);
		margin-inline: auto;
		padding: 1.25rem 0 3rem;
	}




	.dentro-de {
		margin: 3.5rem 0 1rem;
		font-family: var(--fuente-titulo);
		font-size: clamp(1.7rem, 4vw, 2.6rem);
		letter-spacing: -0.03em;
	}

	.primero {
		margin-top: 0;
	}

	em {
		color: #c49bff;
		font-style: normal;
	}

	.filtros {
		display: flex;
		flex-wrap: wrap;
		gap: 0.45rem;
	}

	.filtros[hidden] {
		display: none;
	}

	.filtros button {
		cursor: pointer;
		min-height: 2.75rem;
		padding: 0.4rem 0.7rem;
		border: 1px solid #ffffff2d;
		border-radius: 0.45rem;
		background: transparent;
		color: inherit;
		font: inherit;
		font-size: 0.88rem;
	}

	.filtros button:hover {
		border-color: #c49bff;
	}

	.filtros button[aria-pressed='true'] {
		background: #c49bff;
		border-color: #c49bff;
		color: #171122;
		font-weight: 700;
	}

	.filtros button:focus-visible {
		outline-color: #fff;
	}

	.recuento {
		min-height: 1.5rem;
		margin: 0.75rem 0 0;
		color: #bfbbcb;
		font-size: 0.9rem;
	}

	.cierre {
		--fondo-lamina: #171123;
		/* Sin colapso de márgenes: la comunidad no deja una franja negra antes del pie. */
		display: flow-root;
	}
</style>
