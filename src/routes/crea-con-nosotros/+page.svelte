<script lang="ts">
	import Seo from '#lib/Seo.svelte';
	import { discord, repo } from '#lib/sitio.ts';
</script>

<Seo titulo="Crea con nosotros · NiniDev20" descripcion="NiniDev20 está empezando. Únete al Discord para conversar, mostrar lo que creas y construir open source en comunidad." />

<main class="pagina">
	<p class="consola" aria-hidden="true">&gt; git clone comunidad</p>
	<h1>Crea con nosotros</h1>
	<p class="entrada">
		NiniDev20 está empezando, y ese es el mejor momento para llegar: lo que hagamos ahora le da forma
		a todo lo que viene.
	</p>

	<h2>En el Discord</h2>
	<ul class="pasos">
		<li><strong>Conversa</strong> sobre IA, JavaScript, TypeScript, Rust y lo que salga esta semana.</li>
		<li><strong>Muestra lo tuyo</strong> en <span class="canal">#muestra-lo-tuyo</span>, por pequeño que sea.</li>
		<li><strong>Sigue la <span class="canal">#bitácora</span></strong> para ver cómo avanza el laboratorio.</li>
	</ul>
	<p><a class="boton principal" href={discord} rel="noopener">Únete al Discord</a></p>

	<h2>En el código</h2>
	<p>
		Todo lo que construimos es open source. Esta misma web se hace en abierto: puedes leer cómo se
		construye, abrir un issue si ves algo roto o proponer una mejora.
	</p>
	<p><a class="boton" href={repo} rel="noopener">Ver el repositorio</a></p>

	<p class="nota">No importa tu nivel. Si te gusta crear, aquí tienes sitio.</p>
</main>

<style>
	.pasos {
		margin: 0 0 1.5rem;
		padding-left: 1.25rem;
		color: var(--texto-suave);
		display: grid;
		gap: 0.5rem;
	}

	.pasos strong {
		color: var(--texto);
	}

	.canal {
		font-family: var(--fuente-codigo);
		font-size: 0.92em;
		white-space: nowrap;
		color: var(--lila);
	}

	.nota {
		margin-top: 2.5rem;
		color: var(--texto-tenue);
	}
</style>
