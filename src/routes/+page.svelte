<script lang="ts">
	import Seo from '#lib/Seo.svelte';
	import Despertar from '#lib/escenas/Despertar.svelte';
</script>

<Seo
	titulo="NiniDev20 · Laboratorio open source"
	descripcion="NiniDev20 es la comunidad open source de Ricardo Sanjur: un laboratorio para experimentar, construir y compartir. La web está en obra; el Discord ya está abierto."
/>

<!-- La película de Inicio (spec, sección 6). Las escenas 2 a 7 llegan con los tickets #6 y #7. -->
<main class="pelicula">
	<Despertar />
</main>
