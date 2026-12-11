<script lang="ts">
	import Seo from '#lib/Seo.svelte';
	import Pelicula from '#lib/escenas/Pelicula.svelte';
</script>

<Seo
	titulo="NiniDev20 · Laboratorio open source"
	descripcion="NiniDev20 es la comunidad open source de Ricardo Sanjur: un laboratorio para experimentar, construir y compartir. La web está en obra; el Discord ya está abierto."
/>

<!-- La película de Inicio (spec, sección 6). La escena 6 ya muestra los proyectos; su bitácora y la escena 7 llegan con el ticket #7. -->
<main class="pelicula">
	<Pelicula />
</main>
