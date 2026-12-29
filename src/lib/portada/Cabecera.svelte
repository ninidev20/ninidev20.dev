<!--
	Cabecera de una sección (Recreo, ESSIA): escenas ilustradas de Arais que se turnan, cada una con
	su frase y su botón. En el HTML va solo el dibujo de la primera; los demás se piden cuando la
	página ya cargó. Se detiene con el botón, al pasar el mouse, al enfocar algo y con movimiento
	reducido. Sin JavaScript se queda la primera.
-->
<script lang="ts" module>
	import type { Destino } from '#lib/destinos.ts';

	export interface Escena {
		/** Nombre de los archivos en static/anime/ (1400, 1672 y movil, en AVIF y WebP). */
		imagen: string;
		alt: string;
		/** Nombre corto, para el botón que lleva a la escena. */
		nombre: string;
		titulo: string;
		realce: string;
		texto: string;
		acciones: ({ texto: string } & Destino)[];
	}

	const TURNO_MS = 8000;
</script>

<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { destinos } from '#lib/destinos.ts';

	interface Props {
		/** El nombre de la sección, para la ruta de navegación. */
		seccion: string;
		escenas: readonly Escena[];
		emblema: Snippet;
	}
	let { seccion, escenas, emblema }: Props = $props();

	let actual = $state(0);
	let viva = $state(false);
	let anda = $state(false);
	let quieta = $state(false);
	/** Escenas cuyo dibujo ya se pidió. */
	let pedidas = $state(1);

	onMount(() => {
		viva = true;
		anda = !matchMedia('(prefers-reduced-motion: reduce)').matches;
		const pedir = () => (pedidas = escenas.length);
		if (document.readyState === 'complete') pedir();
		else addEventListener('load', pedir, { once: true });
		return () => removeEventListener('load', pedir);
	});

	$effect(() => {
		if (!anda || quieta || pedidas < 2) return;
		const turno = setTimeout(() => {
			if (!document.hidden) actual = (actual + 1) % escenas.length;
		}, TURNO_MS);
		// `actual` se lee para que cada escena tenga su turno completo, también si se eligió a mano.
		void actual;
		return () => clearTimeout(turno);
	});

	const anchas = (i: string, f: string) => `/anime/${i}-1400.${f} 1400w, /anime/${i}-1672.${f} 1672w`;
</script>

<section
	class="cabecera"
	aria-label="Escenas de {seccion}"
	onpointerenter={(e) => e.pointerType === 'mouse' && (quieta = true)}
	onpointerleave={() => (quieta = false)}
	onfocusin={() => (quieta = true)}
	onfocusout={() => (quieta = false)}
>
	<div class="artes">
		{#each escenas as e, i (e.imagen)}
			{#if i < pedidas}
				<picture class="arte" class:activa={i === actual}>
					<source media="(min-width: 48rem)" type="image/avif" srcset={anchas(e.imagen, 'avif')} sizes="100vw" />
					<source media="(min-width: 48rem)" type="image/webp" srcset={anchas(e.imagen, 'webp')} sizes="100vw" />
					<source type="image/avif" srcset="/anime/{e.imagen}-movil.avif" />
					<img
						src="/anime/{e.imagen}-movil.webp"
						alt={i === actual ? e.alt : ''}
						width="860"
						height="688"
						loading="eager"
						fetchpriority={i ? 'low' : 'high'}
						decoding="async"
					/>
				</picture>
			{/if}
		{/each}
	</div>

	<div class="encima">
		<nav class="migas" aria-label="Estás en">
			<a href={destinos.inicio.href}>Inicio</a> <span aria-hidden="true">/</span>
			<span aria-current="page">{seccion}</span>
		</nav>

		<div class="textos">
			{#each escenas as e, i (e.imagen)}
				<div class="texto" class:activa={i === actual} inert={i !== actual}>
					{#if i === 0}
						<div class="emblema">{@render emblema()}</div>
						<h1>{e.titulo}<em>{e.realce}</em></h1>
					{:else}
						<h2>{e.titulo}<em>{e.realce}</em></h2>
					{/if}
					<p>{e.texto}</p>
					<div class="acciones">
						{#each e.acciones as a, k (a.href)}
							<a class={k ? 'borde' : 'lleno'} href={a.href} rel={a.externo ? 'external' : undefined}>{a.texto}</a>
						{/each}
					</div>
				</div>
			{/each}
		</div>

		<div class="mandos" hidden={!viva}>
			{#each escenas as e, i (e.imagen)}
				<button type="button" class="ir" aria-label="Ver: {e.nombre}" aria-current={i === actual ? 'true' : undefined} onclick={() => (actual = i)}><span></span></button>
			{/each}
			<button type="button" class="pausa" aria-label={anda ? 'Detener las escenas' : 'Mover las escenas'} onclick={() => (anda = !anda)}>
				<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d={anda ? 'M2 1h3v10H2zM7 1h3v10H7z' : 'M2 1l9 5-9 5z'} fill="currentColor" /></svg>
			</button>
		</div>
	</div>
</section>

<style>
	.cabecera {
		--noche-anime: #0c0b24;
		position: relative;
		background: linear-gradient(var(--noche-anime) 70%, var(--fondo-lamina, #171123));
		overflow: clip;
	}

	.artes {
		position: relative;
		aspect-ratio: 5 / 4;
		overflow: clip;
	}

	.arte {
		position: absolute;
		inset: 0;
		opacity: 0;
		transition: opacity 0.9s ease;
	}

	.arte.activa {
		opacity: 1;
	}

	.arte img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.artes::after {
		content: '';
		position: absolute;
		inset: -1px;
		background: linear-gradient(transparent 62%, var(--noche-anime));
	}

	.encima {
		position: relative;
		display: flex;
		flex-direction: column;
		width: var(--ancho);
		margin: -1.5rem auto 0;
		padding-bottom: 2rem;
		color: #f6f3fa;
		text-shadow: 0 2px 8px #08041b;
	}

	.migas {
		font-size: 0.9rem;
		color: #d9d2ea;
	}

	.migas a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		color: #dfcaff;
	}

	/* Todas las frases ocupan la misma celda: al cambiar de escena, la página no salta. */
	.textos {
		display: grid;
	}

	.texto {
		grid-area: 1 / 1;
		align-self: start;
		max-width: 34rem;
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 0.45s ease,
			visibility 0s 0.45s;
	}

	.texto.activa {
		opacity: 1;
		visibility: visible;
		transition: opacity 0.7s ease 0.25s;
	}

	.emblema {
		width: 8.5rem;
		margin: 0 0 0.75rem -0.6rem;
	}

	h1,
	h2 {
		margin: 0 0 0.9rem;
		font-family: var(--fuente-titulo);
		font-size: clamp(2.4rem, 5.4vw, 4.4rem);
		line-height: 1;
		letter-spacing: -0.05em;
		text-wrap: balance;
	}

	em {
		color: #d9a6ff;
		font-style: normal;
	}

	p {
		margin: 0;
		color: #ece6f7;
		font-size: clamp(1.05rem, 1.6vw, 1.2rem);
	}

	.acciones {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin-top: 1.4rem;
	}

	.acciones a {
		display: inline-flex;
		align-items: center;
		min-height: 3.1rem;
		padding: 0.6rem 1.35rem;
		border: 2px solid transparent;
		border-radius: 0.7rem;
		font-weight: 700;
		text-decoration: none;
		text-shadow: none;
	}

	.acciones .lleno {
		background: #db94ff;
		color: #14061c;
	}

	.acciones .lleno:hover {
		background: #e8b6ff;
		color: #14061c;
	}

	.acciones .borde {
		border-color: #fff;
		background: #0c0b2499;
		color: #fff;
	}

	.acciones .borde:hover {
		background: #ffffff24;
	}

	.mandos {
		display: flex;
		align-items: center;
		margin: 0 0 0 -0.4rem;
		/* En el teléfono van pegados al dibujo, para ver qué cambia. */
		order: -1;
	}

	.mandos[hidden] {
		display: none;
	}

	.mandos button {
		display: grid;
		place-items: center;
		min-width: 2.75rem;
		height: 2.75rem;
		padding: 0 0.4rem;
		border: 0;
		background: none;
		color: #fff;
		cursor: pointer;
	}

	.ir span {
		width: 1.9rem;
		height: 0.32rem;
		border-radius: 1rem;
		background: #ffffff66;
		transition:
			width 0.3s,
			background 0.3s;
	}

	.ir:hover span {
		background: #fff;
	}

	.ir[aria-current] span {
		width: 2.9rem;
		background: #db94ff;
	}

	@media (min-width: 48rem) {
		.artes {
			height: 27rem;
			aspect-ratio: auto;
		}

		.arte img {
			object-position: 100% 45%;
		}
	}

	/* Con espacio, el texto va sobre el lado oscuro que Arais dejó libre en cada dibujo. */
	@media (min-width: 62rem) {
		.cabecera {
			display: grid;
			min-height: clamp(34rem, 46vw, 58rem);
		}

		.artes {
			position: absolute;
			inset: 0;
			height: auto;
		}

		.artes::after {
			background:
				linear-gradient(transparent 82%, var(--fondo-lamina, #171123)),
				linear-gradient(90deg, #09041ed9, #09041e94 32%, transparent 56%);
		}

		.encima {
			display: grid;
			grid-template-rows: auto 1fr auto;
			margin-top: 0;
			padding: 0.75rem 0 3.5rem;
		}

		.texto {
			align-self: center;
			max-width: min(34rem, 40vw);
		}

		p {
			max-width: 25rem;
		}

		.mandos {
			order: 0;
		}

		.emblema {
			width: 11rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.arte,
		.texto,
		.texto.activa,
		.ir span {
			transition: none;
		}
	}
</style>
