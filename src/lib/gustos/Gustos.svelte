<!--
	El corazón y la estrella de un juego. Guardan su lugar desde el principio y aparecen al hidratar, para
	que nada se mueva y nadie toque un botón que todavía no hace nada. Con cero likes sale solo el corazón.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { abrir, cuantos, darLike, marcarFavorito, mio, recordar } from './mios.svelte.ts';

	let { id, nombre }: { id: string; nombre: string } = $props();
	let listo = $state(false);
	let falla = $state('');
	const gusta = $derived(mio.gustos.includes(id));
	const favorito = $derived(mio.favoritos.includes(id));
	const n = $derived(cuantos(id));
	const numero = new Intl.NumberFormat('es-PA');

	onMount(() => {
		recordar();
		listo = true;
		if (document.readyState === 'complete') void abrir();
		else {
			addEventListener('load', abrir, { once: true });
			return () => removeEventListener('load', abrir);
		}
	});
	/** Los toques de un mismo botón van en fila, para que lleguen al servidor en orden. El otro botón no espera. */
	function enFila(que: (id: string) => Promise<unknown>) {
		let turno: Promise<unknown> = Promise.resolve();
		return () => {
			falla = '';
			turno = turno.then(() => que(id)).catch((e: Error) => (falla = e.message));
		};
	}
	const like = enFila(darLike), estrella = enFila(marcarFavorito);
</script>

<div>
	<div class={['botones', { listo }]}>
		<button type="button" class="like" aria-pressed={gusta} onclick={like}>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500 4.200 12.900a5 5 0 0 1 7.100-7.100l.7.700.7-.7a5 5 0 0 1 7.100 7.100z" /></svg>
			<span class="solo-lectores">Me gusta {nombre}</span>
			{#if n}<span class="n">{numero.format(n)}<span class="solo-lectores"> {n === 1 ? 'like' : 'likes'}</span></span>{/if}
		</button>
		<button type="button" class="favorito" aria-pressed={favorito} title={favorito ? 'Quitar de favoritos' : 'Agregar a favoritos'} onclick={estrella}>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.300 2.700 5.500 6 .9-4.350 4.200 1 6L12 17.100l-5.350 2.800 1-6L3.300 9.700l6-.9z" /></svg>
			<span class="solo-lectores">{nombre} en favoritos</span>
		</button>
	</div>
	<p role="status">{falla}</p>
</div>

<style>
	/* --lado: a dónde se pegan los botones, según la ficha. */
	.botones {
		display: flex;
		justify-content: var(--lado, start);
		gap: 0.25rem;
		visibility: hidden;
	}
	.botones.listo {
		visibility: visible;
	}
	button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.4rem;
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0 0.6rem;
		border: 0;
		border-radius: 0.6rem;
		background: transparent;
		color: #fff;
		font: inherit;
		font-size: 0.95rem;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		cursor: pointer;
	}
	button:hover {
		background: #ffffff1f;
	}
	button:focus-visible {
		outline-color: #fff;
	}
	svg {
		flex: none;
		width: 1.5rem;
		height: 1.5rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.8;
		stroke-linejoin: round;
	}
	[aria-pressed='true'] svg {
		fill: var(--lleno);
		stroke: var(--lleno);
	}
	.like {
		--lleno: #ff6f91;
	}
	.favorito {
		--lleno: #ffca44;
	}
	p:empty {
		display: none;
	}
	p {
		margin: 0.25rem 0 0;
		font-size: 0.88rem;
		line-height: 1.4;
		text-align: var(--lado, start);
	}
	@media (prefers-reduced-motion: no-preference) {
		svg {
			transition: scale 160ms ease-out;
		}
		button:active svg {
			scale: 0.82;
		}
	}
</style>
