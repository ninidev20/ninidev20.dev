<!--
	Escena 5 · Construir, aprender, divertirse (spec, sección 6).
	Tres bloques que entran uno por uno al bajar (utilidad `.revelar`).
-->
<script lang="ts">
	import Escena from './Escena.svelte';

	const pilares = [
		{ titulo: 'Construimos', texto: 'Herramientas libres y fáciles de usar.' },
		{
			titulo: 'Aprendemos',
			texto:
				'Programando y compartiendo lo que sabemos. Sin certificados de por medio: lo que importa es saber hacerlo.'
		},
		{
			titulo: 'Nos divertimos',
			texto: 'Retos de programación, directos, noticias y chistes que solo entiende otro dev.'
		}
	];
</script>

<Escena id="pilares" titulo="pilares-titulo" class="pilares">
	<div class="escenario">
		<h2 id="pilares-titulo" class="revelar"><span>Construir, aprender, divertirse.</span></h2>

		<ol class="tarjetas revelar">
			{#each pilares as p, i (p.titulo)}
				<li class="tarjeta" style="--orden: {i}">
					<span class="numero" aria-hidden="true">0{i + 1}</span>
					<h3>{p.titulo}</h3>
					<p>{p.texto}</p>
				</li>
			{/each}
		</ol>

		<p class="cierre revelar">
			<span>
				No importa si llevas años programando o si escribiste tu primera línea ayer.
				<strong>Si te gusta crear, este es tu lugar.</strong>
			</span>
		</p>
	</div>
</Escena>

<style>
	.escenario {
		width: 100%;
		max-width: 72rem;
		margin: 0 auto;
		padding: clamp(3rem, 10vw, 6rem) clamp(1.25rem, 5vw, 3rem);
		display: flex;
		flex-direction: column;
		gap: clamp(1.75rem, 5vw, 3rem);
	}

	h2 {
		margin: 0;
		font-family: var(--fuente-titulo);
		font-size: clamp(1.75rem, 6.5vw, 3rem);
		line-height: 1.1;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}

	h2 > span {
		display: block;
	}

	.tarjetas {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 1rem;
	}

	.tarjeta {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		padding: clamp(1.25rem, 4vw, 1.75rem);
		background: var(--superficie);
		border: 1px solid var(--borde);
		border-radius: 1.25rem;
	}

	.numero {
		font-family: var(--fuente-codigo);
		font-size: 0.9rem;
		color: var(--violeta-claro);
	}

	h3 {
		margin: 0;
		font-family: var(--fuente-titulo);
		font-size: clamp(1.35rem, 4.5vw, 1.6rem);
	}

	.tarjeta p {
		margin: 0;
		color: var(--texto-suave);
		text-wrap: pretty;
	}

	.cierre {
		margin: 0;
		max-width: 40rem;
		font-size: clamp(1.1rem, 3vw, 1.35rem);
		color: var(--texto-suave);
		text-wrap: pretty;
	}

	.cierre > span {
		display: block;
	}

	.cierre strong {
		color: var(--texto);
	}

	@media (min-width: 860px) {
		.tarjetas {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
</style>
