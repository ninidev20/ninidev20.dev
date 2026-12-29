<script lang="ts">
	import { onMount, tick } from 'svelte';
	import Seo from '#lib/Seo.svelte';
	import Comunidad from '#lib/portada/Comunidad.svelte';
	import EmblemaRecreo from '#lib/juegos/EmblemaRecreo.svelte';
	import Estante from '#lib/juegos/Estante.svelte';
	import { juegos } from '#lib/juegos.ts';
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

	let filtro: Categoria | 'todas' = $state('todas');
	const visibles = $derived(new Set(filtrar(experiencias, filtro).map((e) => e.id)));
	const opciones: (Categoria | 'todas')[] = ['todas', ...CATEGORIAS];

	/* Sin JavaScript no hay filtro roto: solo la lista completa. El filtro aparece al cargar. */
	let conFiltro = $state(false);
	onMount(() => (conFiltro = true));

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
	descripcion="Recreo, los juegos de navegador de NiniDev20: Pumzaka, Noctara, Aevora y Myria. En camino: Heliara, Zadkira y Villamona."
	vista={{ ruta: '/recreo-og.jpg', tipo: 'image/jpeg', alt: 'Emblema de Recreo, una campana de mano con el botón de jugar, junto al lema «La magia de divertirse»' }}
/>

<!-- Todos los juegos (juegos.ts) y, debajo, las partidas que viven dentro de Myria. -->
<main class="juegos">
	<section class="catalogo" aria-labelledby="titulo">
		<nav class="migas" aria-label="Estás en">
			<a href={destinos.inicio.href}>Inicio</a> <span aria-hidden="true">/</span>
			<span aria-current="page">Recreo</span>
		</nav>
		<header class="cabeza">
			<div>
				<h1 id="titulo">Recreo<em>, la magia de divertirse.</em></h1>
				<p class="entrada">Los juegos de NiniDev20, para jugar en tu navegador. Cada uno dice cómo está: algunos ya se juegan y otros vienen en camino.</p>
			</div>
			<div class="emblema"><EmblemaRecreo /></div>
		</header>
		<Estante lista={juegos} />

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
		width: var(--ancho);
		margin-inline: auto;
		padding: 1.25rem 0 3rem;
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

	.migas a:hover {
		color: #fff;
	}

	.cabeza {
		display: grid;
		align-items: center;
		gap: 0 3rem;
	}

	.emblema {
		width: min(15rem, 58vw);
		margin-inline: auto;
	}

	@media (min-width: 56rem) {
		.cabeza {
			grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr);
		}

		.emblema {
			width: min(22rem, 100%);
		}
	}

	.dentro-de {
		margin: 3.5rem 0 1rem;
		font-family: var(--fuente-titulo);
		font-size: clamp(1.7rem, 4vw, 2.6rem);
		letter-spacing: -0.03em;
	}

	h1 {
		margin: 0.8rem 0;
		font-family: var(--fuente-titulo);
		font-size: clamp(2.5rem, 6.6vw, 5rem);
		line-height: 0.98;
		letter-spacing: -0.06em;
		text-wrap: balance;
	}

	h1 em {
		color: #c49bff;
		font-style: normal;
	}

	.entrada {
		max-width: 40ch;
		margin: 0 0 1.5rem;
		color: #bfbbcb;
		font-size: clamp(1.02rem, 2vw, 1.15rem);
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
