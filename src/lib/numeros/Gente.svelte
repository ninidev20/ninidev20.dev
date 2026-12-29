<!--
	Cuánta gente juega, sobre la ventana de un juego: «12 jugando ahora» o «340 partidas jugadas». Llega
	después de que la página cargó y no mueve nada de su sitio. Si no hay qué decir, no sale.
-->
<script lang="ts">
	import { onMount } from 'svelte';

	let { id }: { id: string } = $props();
	let texto = $state('');
	let vivo = $state(false);

	onMount(() => {
		const pedir = async () => {
			try {
				const m = await import(/* @vite-ignore */ `${location.origin}/latido.js`);
				const g = (await m.todos())[id];
				texto = m.decir(g);
				vivo = !!g?.ahora;
			} catch {
				// Sin este dato la página está completa.
			}
		};
		if (document.readyState === 'complete') void pedir();
		else {
			addEventListener('load', pedir, { once: true });
			return () => removeEventListener('load', pedir);
		}
	});
</script>

{#if texto}<p class={{ vivo }}>{texto}</p>{/if}

<style>
	p {
		position: absolute;
		z-index: 2;
		left: 0.75rem;
		bottom: 0.75rem;
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		margin: 0;
		padding: 0.25rem 0.7rem;
		border-radius: 999px;
		background: #0d0916d9;
		color: #fff;
		font-size: 0.88rem;
		font-weight: 600;
		line-height: 1.4;
	}
	.vivo::before {
		content: '';
		width: 0.55rem;
		height: 0.55rem;
		border-radius: 50%;
		background: #5fe39d;
	}
	@keyframes llegar {
		from {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		p {
			animation: llegar 250ms ease-out;
		}
	}
</style>
