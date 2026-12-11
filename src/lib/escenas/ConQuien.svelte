<!--
	Escena 2 · «¿Con quién hablas de esto?» (spec, sección 6).
	Ricardo cuenta algo técnico emocionante y los amigos responden «??».
	Las burbujas entran una a una al bajar (utilidad `.revelar`).
-->
<script lang="ts">
	import Escena from './Escena.svelte';

	interface Mensaje {
		quien: 'mio' | 'otro';
		autor: string;
		texto: string;
	}

	const mensajes: Mensaje[] = [
		{
			quien: 'mio',
			autor: 'Ricardo',
			texto: '¡Anoche armé un sistema multiagente que se reparte el trabajo solo!'
		},
		{ quien: 'otro', autor: 'Amigo', texto: '??' },
		{
			quien: 'mio',
			autor: 'Ricardo',
			texto: 'Y encontré una librería que automatiza el 75 % de lo que hacía a mano.'
		},
		{ quien: 'otro', autor: 'Otro amigo', texto: '??' }
	];
</script>

<Escena id="con-quien" titulo="con-quien-titulo" class="con-quien">
	<div class="escenario">
		<div class="texto revelar">
			<h2 id="con-quien-titulo">¿Con quién hablas de esto?</h2>
			<p style="--orden: 1">
				Lo último en IA, el agente que armé anoche, la librería que me ahorró horas de trabajo.
				Cosas que no siempre puedes contar en la mesa sin que te miren raro.
			</p>
		</div>

		<ol class="chat revelar" aria-label="Chat de ejemplo">
			{#each mensajes as m, i (i)}
				<li
					class="mensaje {m.quien}"
					style="--orden: {i}; --revelar-y: 1.5rem; --revelar-escala: 0.92"
				>
					<span class="autor">{m.autor}</span>
					<p class="globo">{m.texto}</p>
				</li>
			{/each}
		</ol>
	</div>
</Escena>

<style>
	.escenario {
		width: 100%;
		max-width: 72rem;
		margin: 0 auto;
		padding: clamp(3rem, 10vw, 6rem) clamp(1.25rem, 5vw, 3rem);
		display: grid;
		gap: clamp(2rem, 6vw, 3.5rem);
		align-items: center;
	}

	.texto {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	h2 {
		margin: 0;
		font-family: var(--fuente-titulo);
		font-size: clamp(1.75rem, 6.5vw, 3rem);
		line-height: 1.1;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}

	.texto p {
		margin: 0;
		color: var(--texto-suave);
		font-size: clamp(1.05rem, 2.8vw, 1.25rem);
		text-wrap: pretty;
	}

	.chat {
		list-style: none;
		margin: 0;
		padding: clamp(1rem, 4vw, 1.5rem);
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
		background: var(--superficie);
		border: 1px solid var(--borde);
		border-radius: 1.25rem;
	}

	.mensaje {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		max-width: 85%;
	}

	.mensaje.mio {
		align-self: flex-end;
		align-items: flex-end;
		transform-origin: bottom right;
	}

	.mensaje.otro {
		align-self: flex-start;
		align-items: flex-start;
		transform-origin: bottom left;
	}

	.autor {
		font-size: 0.8rem;
		color: var(--texto-tenue);
	}

	.globo {
		margin: 0;
		padding: 0.65rem 0.95rem;
		border-radius: 1.1rem;
		font-size: clamp(0.98rem, 2.6vw, 1.05rem);
		line-height: 1.4;
		overflow-wrap: anywhere;
	}

	.mio .globo {
		background: #7020f6;
		color: #ffffff;
		border-bottom-right-radius: 0.3rem;
	}

	.otro .globo {
		background: var(--borde);
		color: var(--texto);
		border-bottom-left-radius: 0.3rem;
		font-family: var(--fuente-codigo);
		font-weight: 700;
		font-size: 1.15rem;
	}

	@media (min-width: 860px) {
		.escenario {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			column-gap: clamp(2.5rem, 5vw, 4.5rem);
		}
	}
</style>
