<script lang="ts">
	import { destinos } from '#lib/destinos.ts';
</script>

<!-- La barra enlaza aquí (/#comunidad). Discord y la página de colaboración que ya existen. -->
<section class="comunidad" id="comunidad" aria-labelledby="comunidad-titulo">
	<div>
		<p class="ojo">Comunidad abierta</p>
		<h2 id="comunidad-titulo">Construye con nosotros.</h2>
		<p>
			Prueba un proyecto, cuenta qué no funciona o trae una idea. No tienes que saber programar para
			sumar.
		</p>
	</div>
	<div class="acciones">
		<a class="accion lila" href={destinos.discord.href} rel="noopener"
			>Entrar a Discord <span aria-hidden="true">↗</span></a
		>
		<a class="accion linea" href={destinos.colaborar.href}
			>Cómo colaborar <span aria-hidden="true">→</span></a
		>
	</div>
</section>

<style>
	.comunidad {
		width: var(--ancho);
		margin: 0 auto 3.5rem;
		padding: 2rem 2.1rem;
		border-radius: 1rem;
		background: #262038;
		color: #f6efff;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1.5rem;
		scroll-margin-top: 1.5rem;
	}

	.ojo {
		color: #dfb7ff;
		margin-bottom: 0.5rem;
	}

	h2 {
		margin: 0;
		font-family: var(--fuente-titulo);
		font-size: clamp(1.8rem, 5vw, 2.15rem);
		letter-spacing: -0.05em;
		line-height: 1.05;
	}

	h2 + p {
		margin: 0.5rem 0 0;
		color: #d9cee6;
		font-size: 0.95rem;
		max-width: 63ch;
	}

	.acciones {
		flex-shrink: 0;
	}

	@media (max-width: 42.5rem) {
		.comunidad {
			display: block;
			padding: 1.35rem 1.1rem;
			margin-bottom: 2rem;
		}

		.acciones {
			margin-top: 1rem;
		}
	}
</style>
