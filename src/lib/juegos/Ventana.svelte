<!--
	Una ventana a un juego: la imagen va en el HTML y se ve al instante. El video, mudo y en bucle,
	se pide después de que la página cargó y cuando la ventana se acerca. Fuera de la pantalla se
	pausa. Si el juego tiene portada ilustrada, se queda a la vista un momento antes del video. Con
	movimiento reducido o ahorro de datos se queda la imagen.
-->
<script lang="ts">
	import type { Toma } from '#lib/juegos.ts';
	import { clips } from './movimiento.svelte.ts';

	/** Lo que dura la portada con la ventana a la vista antes de que entre el video. */
	const PORTADA_MS = 2200;

	let { juego }: { juego: Toma } = $props();
	let video: HTMLVideoElement | undefined = $state();
	let cerca = $state(false);
	let lista = $state(false);
	let anda = $state(false);

	function abrir(marco: HTMLElement) {
		const src = juego.clip;
		const red = (navigator as { connection?: { saveData?: boolean } }).connection;
		if (!src || red?.saveData || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		let turno: ReturnType<typeof setTimeout> | undefined;
		// La portada se cuenta desde que se ve al menos la mitad, no desde que se acerca.
		const mirada = new IntersectionObserver(
			([e]) => {
				clearTimeout(turno);
				if (e.isIntersecting) turno = setTimeout(() => ((lista = true), mirada.disconnect()), PORTADA_MS);
			},
			{ threshold: 0.5 }
		);
		if (juego.portada) mirada.observe(marco);
		else lista = true;
		const vigia = new IntersectionObserver(
			([e]) => {
				cerca = e.isIntersecting;
				if (!cerca || video) return;
				const v = document.createElement('video');
				v.muted = v.loop = v.playsInline = true;
				v.src = src;
				v.addEventListener('playing', () => (anda = true), { once: true });
				marco.querySelector<HTMLElement>('.lienzo')!.appendChild(v);
				video = v;
			},
			{ rootMargin: '120px' }
		);
		const empezar = () => vigia.observe(marco);
		if (document.readyState === 'complete') empezar();
		else addEventListener('load', empezar, { once: true });
		return () => {
			removeEventListener('load', empezar);
			vigia.disconnect();
			mirada.disconnect();
			clearTimeout(turno);
			video?.remove();
			video = undefined;
		};
	}

	$effect(() => {
		if (!video) return;
		// El navegador puede negarse a reproducir solo (modo de poca batería): queda la imagen.
		if (cerca && lista && !clips.pausados) video.play().catch(() => {});
		else video.pause();
	});
</script>

<div class="ventana" class:pixel={juego.pixel} class:anda {@attach abrir}>
	<picture>
		{#if juego.portada}<source type="image/avif" srcset="/anime/{juego.portada}.avif" />{/if}
		<img
			class:suave={juego.portada}
			src={juego.portada ? `/anime/${juego.portada}.webp` : juego.poster}
			alt={juego.descripcion}
			width="640"
			height="360"
			loading="lazy"
			decoding="async"
		/>
	</picture>
	<div class="lienzo" aria-hidden="true"></div>
</div>
{#if anda}
	<button type="button" class="pausa" aria-pressed={clips.pausados} aria-label="Pausar los videos" onclick={() => (clips.pausados = !clips.pausados)}>
		<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="currentColor" d={clips.pausados ? 'M4 2l9 6-9 6z' : 'M3 2h4v12H3zM9 2h4v12H9z'} /></svg>
	</button>
{/if}

<style>
	.ventana,
	.lienzo {
		position: absolute;
		inset: 0;
	}
	.ventana {
		overflow: hidden;
		border-radius: inherit;
	}
	img,
	.lienzo :global(video) {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: var(--foco, 50% 50%);
	}
	.pixel img:not(.suave),
	.pixel .lienzo :global(video) {
		image-rendering: pixelated;
	}
	.lienzo {
		opacity: 0;
		transition: opacity 600ms;
	}
	.anda .lienzo {
		opacity: 1;
	}
	.pausa {
		position: absolute;
		z-index: 3;
		top: 0.75rem;
		right: 0.75rem;
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		border: 1px solid #ffffff3d;
		border-radius: 50%;
		background: #0d0916b3;
		color: #fff;
		cursor: pointer;
	}
	.pausa:hover {
		background: #0d0916;
	}
</style>
