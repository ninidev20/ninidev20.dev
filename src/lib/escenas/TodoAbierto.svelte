<!--
	Escena 3 · Todo abierto (spec, sección 6).
	Bloques de código con candado que se abren a medida que se baja.

	Cada bloque declara su propia línea de tiempo `--bloque`: el velo se aclara
	y el arco del candado sube mientras el bloque cruza la pantalla. Sin
	animaciones se ven abiertos y legibles (estado final).
-->
<script lang="ts">
	import Escena from './Escena.svelte';

	const bloques = [
		{
			archivo: 'LICENSE',
			codigo: 'GNU AFFERO GENERAL PUBLIC LICENSE\nVersion 3, 19 November 2007\n\nEveryone is permitted to copy and distribute…'
		},
		{
			archivo: 'terminal',
			codigo: '$ git clone github.com/ninidev20/ninidev20.dev'
		},
		{
			archivo: 'nini.ts',
			codigo: "export const software = 'abierto';\nexport const cobramos = ['servicio', 'infraestructura'];"
		}
	];
</script>

<Escena id="todo-abierto" titulo="todo-abierto-titulo" class="todo-abierto">
	<div class="escenario">
		<div class="texto revelar">
			<h2 id="todo-abierto-titulo">Todo el software, abierto.</h2>
			<p style="--orden: 1">Lo que se paga es el servicio, no el programa.</p>
		</div>

		<ul class="bloques" aria-hidden="true">
			{#each bloques as b, i (b.archivo)}
				<li class="bloque" style="--orden: {i}">
					<div class="tarjeta">
						<div class="cabecera">
							<span class="archivo">{b.archivo}</span>
							<svg class="candado" viewBox="0 0 24 24" width="22" height="22">
								<path class="arco" d="M7 11V8a5 5 0 0 1 10 0v3" />
								<rect x="5" y="11" width="14" height="10" rx="2" />
							</svg>
						</div>
						<div class="cuerpo">
							<pre>{b.codigo}</pre>
							<div class="velo"></div>
						</div>
					</div>
				</li>
			{/each}
		</ul>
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

	.bloques {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.tarjeta {
		background: var(--superficie);
		border: 1px solid var(--borde);
		border-radius: 1rem;
		overflow: hidden;
	}

	.cabecera {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.55rem 0.9rem;
		border-bottom: 1px solid var(--borde);
	}

	.archivo {
		font-family: var(--fuente-codigo);
		font-size: 0.85rem;
		color: var(--texto-tenue);
	}

	.candado {
		flex: none;
		fill: none;
		stroke: var(--violeta-claro);
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
		overflow: visible;
	}

	.candado rect {
		fill: rgb(167 139 250 / 0.2);
	}

	/* Estado final: el candado está abierto (el arco subido y girado). */
	.arco {
		transform-box: fill-box;
		transform-origin: 100% 100%;
		transform: translateY(-3px) rotate(28deg);
	}

	.cuerpo {
		position: relative;
	}

	pre {
		margin: 0;
		padding: 0.9rem 1rem;
		font-family: var(--fuente-codigo);
		font-size: clamp(0.8rem, 2.4vw, 0.92rem);
		line-height: 1.55;
		color: var(--lila);
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}

	/* Velo rayado que tapa el código mientras está «cerrado». */
	.velo {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: repeating-linear-gradient(
				135deg,
				rgb(5 1 16 / 0.92) 0 10px,
				rgb(21 16 35 / 0.92) 10px 20px
			);
		opacity: 0;
	}

	@media (min-width: 860px) {
		.escenario {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
			column-gap: clamp(2.5rem, 5vw, 4.5rem);
		}
	}

	@supports (animation-timeline: view()) {
		.bloque {
			view-timeline: --bloque block;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		@supports (animation-timeline: view()) {
			.arco {
				animation-name: abrir-candado;
				animation-timing-function: cubic-bezier(0.3, 1.4, 0.5, 1);
				animation-fill-mode: both;
				animation-timeline: --bloque;
				animation-range-start: cover calc(30% + var(--orden) * 4%);
				animation-range-end: cover calc(45% + var(--orden) * 4%);
			}

			.velo {
				animation-name: quitar-velo;
				animation-timing-function: linear;
				animation-fill-mode: both;
				animation-timeline: --bloque;
				animation-range-start: cover calc(38% + var(--orden) * 4%);
				animation-range-end: cover calc(52% + var(--orden) * 4%);
			}

			/* La tarjeta se mueve; el `li` que mide la línea de tiempo, no. */
			.tarjeta {
				animation-name: entrar-bloque;
				animation-timing-function: cubic-bezier(0.2, 0.7, 0.3, 1);
				animation-fill-mode: both;
				animation-timeline: --bloque;
				animation-range: entry 0% entry 90%;
			}
		}
	}

	@keyframes abrir-candado {
		from {
			transform: none;
		}
	}

	@keyframes quitar-velo {
		from {
			opacity: 1;
		}
	}

	@keyframes entrar-bloque {
		from {
			opacity: 0;
			transform: translateY(2rem);
		}
	}
</style>
