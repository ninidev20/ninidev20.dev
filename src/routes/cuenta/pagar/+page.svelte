<!-- El paso entre la cuenta y Tebex: arma la cesta y sigue solo a su página de pago. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { abrirCesta } from '#lib/cuenta/cesta.ts';

	let falla = $state('');
	const seguir = async () => {
		falla = '';
		try {
			// `replace`: al volver atrás desde el pago no se cae otra vez aquí.
			location.replace(await abrirCesta(new URLSearchParams(location.hash.slice(1)), location.origin));
		} catch (e) {
			falla = (e as Error).message;
		}
	};
	onMount(seguir);
</script>

<svelte:head>
	<title>Abriendo el pago · NiniDev20</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="pagina">
	{#if falla}
		<h1>El pago no abrió</h1>
		<p role="alert">{falla}</p>
		<p><button class="boton principal" onclick={seguir}>Probar otra vez</button> <a class="boton" href="/cuenta">Volver a tu cuenta</a></p>
	{:else}
		<h1>Abriendo la página de pago…</h1>
		<p>Te llevamos a Tebex, que es quien cobra. Al terminar vuelves aquí.</p>
		<noscript><p>Para pagar hace falta JavaScript.</p></noscript>
	{/if}
</main>

<style>
	button {
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
</style>
