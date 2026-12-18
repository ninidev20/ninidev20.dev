<!--
	03 · Kinetra: una reproducción del editor real de ESSIA Kinetra con el zorro de ejemplo. El
	marco del editor (capas, rejilla de direcciones, línea de tiempo) es HTML y CSS. El zorro se
	dibuja con el rig y los movimientos reales de Kinetra en canvas, que se bajan solo cuando la
	sección se acerca. Antes de eso, sin JS o con movimiento reducido, se ven los pósters.
-->
<script lang="ts">
	import { despertarVitrina } from '../despertar.ts';

	let viva = $state(false);

	const CAPAS = ['Cabeza', 'Cola', 'Pata trasera lejana', 'Pata trasera cercana', 'Cuerpo', 'Pata delantera lejana', 'Pata delantera cercana'];
	/** Orden de la rejilla, con el centro vacío. El índice es la posición en el póster de direcciones. */
	const REJILLA: (string | null)[] = ['NW', 'N', 'NE', 'W', null, 'E', 'SW', 'S', 'SE'];
	const ORDEN = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
	const FILAS = ['Cabeza', 'Cola', 'Cuerpo', 'Patas'];

	function despertar(figura: HTMLElement) {
		const lienzo = figura.querySelector<HTMLElement>('[data-lienzo]')!;
		return despertarVitrina(figura, lienzo, {
			cargar: () => import('./demo.ts').then((m) => m.default),
			alCambiar: (v) => (viva = v)
		});
	}
</script>

{#snippet icono(d: string)}
	<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path {d} /></svg>
{/snippet}

<figure
	class="kinetra-vivo montaje"
	class:viva
	data-kinetra
	aria-label="El editor de ESSIA Kinetra con el zorro de ejemplo: su esqueleto, cómo camina, cómo gira en ocho direcciones y cómo corre"
	{@attach despertar}
>
	<div class="marco" aria-hidden="true">
		<header class="barra">
			<span class="marca">
				<svg viewBox="0 0 24 24" class="k" focusable="false"><path d="M5 3h4v7.5L15.5 3H21l-7.2 8L21 21h-5.6l-5-7.2L9 15.3V21H5Z" /></svg>
				<b>Kinetra</b><span class="barra-sep">/</span><span>Zorro (ejemplo)</span>
			</span>
			<span class="botones">
				{@render icono('M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11')}
				{@render icono('m15 14 5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13')}
				{@render icono('M5 4h10l4 4v12H5zM14 4v5h5')}
				{@render icono('M5 20h14M12 16V4M7 9l5-5 5 5')}
			</span>
			<span class="exportar">{@render icono('M12 4v11M7 10l5 5 5-5M5 20h14')}Exportar</span>
		</header>

		<aside class="capas">
			<p class="titulo-panel">Capas <span class="mas">+</span></p>
			<ul>
				{#each CAPAS as capa, i (capa)}
					<li class:elegida={i === 0}><span class="mini-capa"></span><span class="nombre">{capa}</span>{@render icono('M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z')}</li>
				{/each}
			</ul>
		</aside>

		<div class="escenario" data-lienzo>
			<div class="herramientas">
				<span class="activa">{@render icono('M5 3l14 8-6 1.5L10 19Z')}</span>
				{@render icono('M5 19 19 5M8 19l-3 0 0-3M16 5h3v3')}
				{@render icono('M20 12a8 8 0 1 1-3-6.2M20 4v5h-5')}
				{@render icono('M8 13V5.5a1.5 1.5 0 0 1 3 0V12m0-7a1.5 1.5 0 0 1 3 0v7m0-5.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-12 0v-1.5a1.5 1.5 0 0 1 3 0')}
				<span class="raya"></span>
				<span class="modo activo" data-modo="montaje">Montaje</span>
				<span class="modo" data-modo="animar">Animar</span>
			</div>
			<img
				class="poster-zorro"
				src="/vitrinas/kinetra/poster.webp"
				alt=""
				width="640"
				height="640"
				loading="lazy"
				decoding="async"
			/>
			<canvas data-escenario></canvas>
			<span class="pie" data-pie>Montaje · Quieto · E · cuadro 1</span>
		</div>

		<aside class="direccion">
			<p class="titulo-panel">Dirección <span class="suave" data-nombre-direccion>Este</span></p>
			<div class="rejilla">
				{#each REJILLA as d, i (i)}
					{#if d}
						<span class="celda" class:activa={d === 'E'} data-celda={d} style:--i={ORDEN.indexOf(d)}>
							<img
								src="/vitrinas/kinetra/direcciones.webp"
								alt=""
								width="1152"
								height="144"
								loading="lazy"
								decoding="async"
								style:object-position="{(ORDEN.indexOf(d) * 100) / 7}% 0"
							/>
							<canvas data-direccion={d}></canvas>
							<small>{d}</small>
						</span>
					{:else}
						<span class="celda centro">{@render icono('M12 3v4M12 17v4M3 12h4M17 12h4M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z')}</span>
					{/if}
				{/each}
			</div>
			<div class="campos">
				<span><small>Dibujo de E</small><b>Claves propias</b></span>
				<span><small>Copiar claves a</small><b>Elegir…</b></span>
			</div>
		</aside>

		<footer class="tiempo">
			<div class="controles">
				<span class="selector" data-estado>Quieto</span>
				<span class="play">{@render icono('M8 5v14l11-7Z')}</span>
				<span class="suave">8 cuadros</span>
			</div>
			<div class="pista">
				<span class="vacia"></span>
				{#each { length: 8 } as _, k (k)}
					<span class="cuadro" class:actual={k === 0} data-cuadro={k}>{String(k + 1).padStart(2, '0')}</span>
				{/each}
				{#each FILAS as fila (fila)}
					<span class="fila">{fila}</span>
					{#each { length: 8 } as _, k (k)}
						<span class="clave"><i></i></span>
					{/each}
				{/each}
			</div>
		</footer>
	</div>
</figure>

<style>
	.kinetra-vivo {
		container: kinetra / inline-size;
		margin: 0;
		--fondo: #110e1a;
		--panel: #1b1727;
		--borde: #2d2742;
		--texto: #ece7f7;
		--suave: #a39bb9;
		--violeta: #9b6bff;
		--lila: #c3a8ff;
	}
	.marco {
		--u: calc(100cqw / 1200);
		display: grid;
		grid-template-columns: calc(230 * var(--u)) 1fr calc(290 * var(--u));
		grid-template-rows: calc(56 * var(--u)) 1fr calc(184 * var(--u));
		grid-template-areas: 'barra barra barra' 'capas escenario direccion' 'tiempo tiempo tiempo';
		height: calc(752 * var(--u));
		overflow: hidden;
		border-radius: calc(22 * var(--u));
		background: var(--fondo);
		color: var(--texto);
		font-size: calc(15 * var(--u));
		box-shadow: 0 1.5rem 3rem -1.5rem #000c;
		user-select: none;
	}
	svg {
		display: block;
		flex: none;
		width: calc(20 * var(--u));
		height: calc(20 * var(--u));
		fill: none;
		stroke: currentColor;
		stroke-width: 1.7;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	p {
		margin: 0;
	}
	.suave {
		color: var(--suave);
		font-weight: 400;
	}

	.barra {
		grid-area: barra;
		display: flex;
		align-items: center;
		gap: calc(18 * var(--u));
		padding: 0 calc(14 * var(--u)) 0 calc(18 * var(--u));
		border-bottom: 1px solid var(--borde);
	}
	.marca {
		display: flex;
		align-items: center;
		gap: calc(10 * var(--u));
		font-size: calc(17 * var(--u));
	}
	.marca b {
		font-size: calc(21 * var(--u));
	}
	.k {
		width: calc(24 * var(--u));
		height: calc(24 * var(--u));
		fill: var(--violeta);
		stroke: none;
	}
	.barra-sep {
		color: var(--suave);
	}
	.botones {
		display: flex;
		gap: calc(22 * var(--u));
		margin-left: auto;
		color: var(--suave);
	}
	.exportar {
		display: flex;
		align-items: center;
		gap: calc(8 * var(--u));
		padding: calc(8 * var(--u)) calc(16 * var(--u));
		border-radius: calc(10 * var(--u));
		background: var(--violeta);
		color: #fff;
		font-weight: 600;
		font-size: calc(16 * var(--u));
	}

	.titulo-panel {
		display: flex;
		align-items: center;
		justify-content: space-between;
		font-weight: 650;
		font-size: calc(17 * var(--u));
		margin-bottom: calc(12 * var(--u));
	}
	.capas,
	.direccion {
		margin: calc(10 * var(--u));
		padding: calc(14 * var(--u));
		border: 1px solid var(--borde);
		border-radius: calc(14 * var(--u));
		background: var(--panel);
		min-height: 0;
		overflow: hidden;
	}
	.capas {
		grid-area: capas;
	}
	.mas {
		display: grid;
		place-items: center;
		width: calc(30 * var(--u));
		height: calc(30 * var(--u));
		border: 1px solid var(--borde);
		border-radius: calc(8 * var(--u));
		font-weight: 400;
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		gap: calc(4 * var(--u));
	}
	li {
		min-width: 0;
		display: flex;
		align-items: center;
		gap: calc(10 * var(--u));
		padding: calc(7 * var(--u)) calc(8 * var(--u));
		border-radius: calc(10 * var(--u));
		font-size: calc(14 * var(--u));
	}
	li.elegida {
		background: #2f2550;
	}
	li svg {
		margin-left: auto;
		color: var(--lila);
		width: calc(17 * var(--u));
		height: calc(17 * var(--u));
	}
	.nombre {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.mini-capa {
		flex: none;
		width: calc(28 * var(--u));
		height: calc(28 * var(--u));
		border-radius: calc(6 * var(--u));
		background: #241e35 radial-gradient(circle at 50% 55%, #2c8f8a 0 28%, transparent 30%);
	}

	.escenario {
		grid-area: escenario;
		position: relative;
		min-height: 0;
		background: radial-gradient(circle, rgba(195, 168, 255, 0.12) 1px, transparent 1.4px) 0 0 / calc(20 * var(--u)) calc(20 * var(--u));
	}
	.herramientas {
		position: absolute;
		z-index: 2;
		top: calc(12 * var(--u));
		left: 50%;
		translate: -50% 0;
		display: flex;
		align-items: center;
		gap: calc(16 * var(--u));
		padding: calc(6 * var(--u)) calc(8 * var(--u));
		border: 1px solid var(--borde);
		border-radius: calc(12 * var(--u));
		background: var(--panel);
		color: var(--texto);
	}
	.herramientas > span.activa {
		display: grid;
		place-items: center;
		padding: calc(6 * var(--u));
		border-radius: calc(8 * var(--u));
		background: var(--violeta);
	}
	.raya {
		align-self: stretch;
		width: 1px;
		background: var(--borde);
	}
	.modo {
		padding: calc(5 * var(--u)) calc(10 * var(--u));
		border-radius: calc(7 * var(--u));
		font-size: calc(14 * var(--u));
		transition: background 250ms ease;
	}
	.modo:global(.activo) {
		background: var(--violeta);
		font-weight: 600;
	}
	.poster-zorro,
	canvas[data-escenario] {
		position: absolute;
		left: 50%;
		bottom: calc(26 * var(--u));
		translate: -50% 0;
		height: calc(100% - 86 * var(--u));
		width: auto;
		aspect-ratio: 1;
	}
	.poster-zorro {
		transition: opacity 500ms ease;
	}
	canvas {
		display: block;
		opacity: 0;
		transition: opacity 500ms ease;
	}
	.viva canvas {
		opacity: 1;
	}
	.viva .poster-zorro {
		opacity: 0;
	}
	.pie {
		position: absolute;
		right: calc(14 * var(--u));
		bottom: calc(8 * var(--u));
		color: var(--suave);
		font-size: calc(12.5 * var(--u));
	}

	.direccion {
		grid-area: direccion;
	}
	.rejilla {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		border: 1px solid var(--borde);
		border-radius: calc(10 * var(--u));
		overflow: hidden;
	}
	.celda {
		position: relative;
		aspect-ratio: 1;
		border: 1px solid #241f35;
		transition: background-color 250ms ease;
	}
	/* Póster: las ocho direcciones en una tira (N, NE, E, SE, S, SW, W, NW); cada celda muestra la suya. */
	.celda img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: opacity 500ms ease;
	}
	.viva .celda img {
		opacity: 0;
	}
	.celda:global(.activa) {
		outline: calc(2 * var(--u)) solid var(--violeta);
		outline-offset: calc(-2 * var(--u));
		background-color: #2a2145;
	}
	.celda.centro {
		display: grid;
		place-items: center;
		color: var(--suave);
	}
	.celda canvas {
		z-index: 1;
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.celda small {
		z-index: 2;
		position: absolute;
		right: calc(6 * var(--u));
		bottom: calc(3 * var(--u));
		color: var(--suave);
		font-size: calc(11 * var(--u));
	}

	.campos {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: calc(10 * var(--u));
		margin-top: calc(14 * var(--u));
		font-size: calc(13 * var(--u));
	}
	.campos small {
		display: block;
		margin-bottom: calc(5 * var(--u));
		color: var(--suave);
		font-size: calc(12.5 * var(--u));
	}
	.campos b {
		display: block;
		padding: calc(7 * var(--u)) calc(10 * var(--u));
		border: 1px solid var(--borde);
		border-radius: calc(8 * var(--u));
		font-weight: 400;
	}

	.tiempo {
		grid-area: tiempo;
		display: grid;
		grid-template-rows: auto 1fr;
		border-top: 1px solid var(--borde);
		min-height: 0;
	}
	.controles {
		display: flex;
		align-items: center;
		gap: calc(16 * var(--u));
		padding: calc(9 * var(--u)) calc(14 * var(--u));
		border-bottom: 1px solid var(--borde);
	}
	.selector {
		min-width: calc(130 * var(--u));
		padding: calc(6 * var(--u)) calc(12 * var(--u));
		border: 1px solid var(--borde);
		border-radius: calc(8 * var(--u));
		background: var(--panel);
	}
	.play {
		display: grid;
		place-items: center;
		width: calc(34 * var(--u));
		height: calc(34 * var(--u));
		border-radius: 50%;
		background: var(--violeta);
	}
	.play svg {
		fill: #fff;
		stroke: none;
		width: calc(16 * var(--u));
		height: calc(16 * var(--u));
	}
	.pista {
		display: grid;
		grid-template-columns: calc(150 * var(--u)) repeat(8, 1fr);
		grid-auto-rows: calc(24 * var(--u));
		font-size: calc(12.5 * var(--u));
	}
	.pista > span {
		display: grid;
		place-items: center;
		border-right: 1px solid #221d33;
	}
	.cuadro {
		color: var(--suave);
		transition: background 120ms ease;
	}
	.cuadro:global(.actual) {
		background: #3a2d6b;
		color: #fff;
		box-shadow: inset 0 0 0 calc(2 * var(--u)) var(--violeta);
	}
	.fila {
		justify-items: start !important;
		padding-left: calc(14 * var(--u));
		color: var(--lila);
	}
	.clave i {
		width: calc(8 * var(--u));
		height: calc(8 * var(--u));
		rotate: 45deg;
		background: var(--violeta);
	}

	/* Contenedor angosto: escenario, una tira de direcciones y la línea de tiempo. */
	@container kinetra (max-width: 34rem) {
		.marco {
			--u: calc(100cqw / 420);
			grid-template-columns: 1fr;
			grid-template-rows: calc(50 * var(--u)) 1fr auto auto;
			grid-template-areas: 'barra' 'escenario' 'direccion' 'tiempo';
			height: calc(660 * var(--u));
		}
		.capas,
		.campos,
		.botones,
		.marca span,
		.titulo-panel,
		.pie,
		.pista > .fila,
		.pista > .vacia {
			display: none;
		}
		.exportar {
			margin-left: auto;
		}
		.direccion {
			margin: 0 calc(10 * var(--u)) calc(8 * var(--u));
			padding: calc(6 * var(--u));
		}
		.rejilla {
			grid-template-columns: repeat(8, 1fr);
		}
		.celda.centro {
			display: none;
		}
		/* En una fila: N NE E SE S SW W NW, como el orden de las direcciones. */
		.celda {
			order: var(--i);
		}
		/* En angosto, una sola fila de claves debajo de los números: se lee sin apretarse. */
		.pista {
			grid-template-columns: repeat(8, 1fr);
			grid-auto-rows: calc(34 * var(--u));
		}
		.pista > .clave:nth-child(n + 19) {
			display: none;
		}
		.controles {
			gap: calc(12 * var(--u));
		}
		.herramientas {
			gap: calc(12 * var(--u));
		}
	}
</style>
