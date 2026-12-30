<!-- La lista de amigos encima de un juego: la abre static/amigos.js en un marco. Va sin cabecera ni pie. -->
<script lang="ts">
	import Amigos from '#lib/amigos/Amigos.svelte';
</script>

<svelte:head>
	<title>Tus amigos · NiniDev20</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main><Amigos dentro /></main>
