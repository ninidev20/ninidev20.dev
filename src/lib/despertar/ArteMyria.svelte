<!-- 01 · Myria: una isla de nueve bloques en 2.5D. Diagramación, no una captura del juego. -->
<script lang="ts">
	import Lamina from './Lamina.svelte';
	import { cubosQueCaen } from './movimiento';

	/** De atrás hacia delante: así encajan en la cascada. */
	const cubos = [
		[250, 83, '#70eab8'],
		[208, 107, '#62d9a1'],
		[292, 107, '#9ce1b8'],
		[250, 130, '#d4be92'],
		[166, 130, '#66b8ac'],
		[334, 130, '#99d6bc'],
		[208, 153, '#75c9a6'],
		[292, 153, '#cdb787'],
		[250, 177, '#51acab']
	] as const;
</script>

<Lamina rotulo="TERRENO / ISLA UMBRAL" pie="09 PIEZAS / 01 ISLA" gesto={cubosQueCaen} fondo="#132d2c">
	<svg viewBox="0 0 500 300" focusable="false">
		<defs>
			<g id="myria-cubo">
				<path d="M0 0L42 23L0 46L-42 23Z" fill="currentColor" />
				<path d="M-42 23L0 46V75L-42 52Z" fill="#284c54" />
				<path d="M42 23L0 46V75L42 52Z" fill="#19333c" />
			</g>
		</defs>
		{#each cubos as [x, y, color], i (i)}
			<use data-cubo href="#myria-cubo" {x} {y} style="color: {color}" />
		{/each}
	</svg>
</Lamina>
