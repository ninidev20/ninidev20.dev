<script lang="ts">
	import { page } from '$app/state';
	import { discord, origen, redes } from '#lib/sitio.ts';

	interface Props {
		titulo: string;
		descripcion: string;
		/** Imagen al compartir, de 1200×630. Sin esto va la de NiniDev20. */
		vista?: { ruta: string; tipo: string; alt: string };
	}

	let { titulo, descripcion, vista }: Props = $props();

	const url = $derived(origen + page.url.pathname);
	const imagen = $derived(origen + (vista?.ruta ?? '/og.jpg'));
	const imagenAlt = $derived(
		vista?.alt ??
		'Nini, la mascota robótica morada, junto al lema: un laboratorio open source para experimentar, construir y compartir.'
	);

	// Datos estructurados del sitio y de quien lo publica (solo en Inicio). Contenido fijo del repo.
	const jsonLd = JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'Organization',
				'@id': `${origen}/#nini`,
				name: 'NiniDev20',
				url: `${origen}/`,
				logo: `${origen}/brand/nini.png`,
				sameAs: [discord, ...redes.map((r) => r.url)]
			},
			{
				'@type': 'WebSite',
				name: 'NiniDev20',
				url: `${origen}/`,
				inLanguage: 'es',
				publisher: { '@id': `${origen}/#nini` }
			}
		]
	}).replaceAll('<', '\\u003c');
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
	<meta property="og:image" content={imagen} />
	<meta property="og:image:type" content={vista?.tipo ?? 'image/jpeg'} />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content={imagenAlt} />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:image:alt" content={imagenAlt} />
	{#if page.url.pathname === '/'}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html `<script type="application/ld+json">${jsonLd}</script>`}
	{/if}
</svelte:head>
