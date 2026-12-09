<script lang="ts">
	import { page } from '$app/state';

	interface Props {
		titulo: string;
		descripcion: string;
	}

	let { titulo, descripcion }: Props = $props();

	const origen = 'https://ninidev20.dev';
	const url = $derived(origen + page.url.pathname);
</script>

<svelte:head>
	<title>{titulo}</title>
	<meta name="description" content={descripcion} />
	<link rel="canonical" href={url} />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="NiniDev20" />
	<meta property="og:locale" content="es_ES" />
	<meta property="og:title" content={titulo} />
	<meta property="og:description" content={descripcion} />
	<meta property="og:url" content={url} />
	<meta property="og:image" content="{origen}/og.jpg" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta
		property="og:image:alt"
		content="Nini, la mascota robótica morada, junto al lema: un laboratorio open source para experimentar, construir y compartir."
	/>
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>
