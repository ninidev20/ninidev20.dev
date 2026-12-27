<script lang="ts">
	import { destinos } from '#lib/destinos.ts';
	import Lamina from './Lamina.svelte';
</script>

<!-- La barra enlaza aquí (/#comunidad). Discord y la página de colaboración que ya existen. -->
<section class="comunidad" id="comunidad" aria-labelledby="comunidad-titulo">
	<Lamina
		imagen="fogata"
		foco="88% 50%"
		alt="Nini flota sobre un grupo de amigos que ríen alrededor de una fogata, bajo la Vía Láctea; entre ellos está el creador de NiniDev20"
	>
		<div class="texto">
			<p class="ojo">Comunidad abierta</p>
			<h2 id="comunidad-titulo">Construye con nosotros.</h2>
			<p>
				Prueba un proyecto, cuenta qué no funciona o trae una idea. No tienes que saber programar para
				sumar.
			</p>
			<div class="acciones">
				<a class="accion lila" href={destinos.discord.href} rel="noopener"
					>Entrar a Discord <span aria-hidden="true">↗</span></a
				>
				<a class="accion linea" href={destinos.colaborar.href}
					>Cómo colaborar <span aria-hidden="true">→</span></a
				>
			</div>
		</div>
	</Lamina>
</section>

<style>
	.comunidad {
		color: #f6efff;
	}

	.texto {
		max-width: 31rem;
	}

	.ojo {
		margin-bottom: 0.5rem;
		color: #dfb7ff;
	}

	h2 {
		margin: 0;
		font-family: var(--fuente-titulo);
		font-size: clamp(2.3rem, 4.4vw, 4rem);
		letter-spacing: -0.045em;
		line-height: 1.05;
	}

	h2 + p {
		margin: 0.75rem 0 1.35rem;
		color: #ece6f7;
		font-size: 1.08rem;
	}

	.accion {
		min-height: 3.1rem;
		text-shadow: none;
	}

	.accion.linea {
		border-color: #fff;
		background: #100b30a6;
	}
</style>
