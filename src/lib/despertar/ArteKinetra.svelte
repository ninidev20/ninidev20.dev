<!--
	03 · Kinetra: una figura recorre la curva de movimiento y se detiene al final.
	Zorro de referencia del guion (no es el rig oficial de Kinetra).
-->
<script lang="ts">
	import Lamina from './Lamina.svelte';
	import { recorrido } from './movimiento';
</script>

<Lamina rotulo="RIG 2D / CURVA DE MOVIMIENTO" pie="FIGURA DE REFERENCIA · SVG" gesto={recorrido} fondo="#302019">
	<svg viewBox="0 0 500 300" focusable="false">
		<path
			data-curva
			d="M68 216 C145 241 185 78 263 137 S368 216 433 82"
			fill="none"
			stroke="#eeb473"
			stroke-width="2"
			stroke-dasharray="6 8"
		/>
		<g fill="#24180e" stroke="#eeb473" stroke-width="2">
			<circle cx="68" cy="216" r="5" />
			<circle cx="263" cy="137" r="5" />
			<circle cx="433" cy="82" r="5" />
		</g>
		<g data-figura transform="translate(433 82)">
			<g transform="translate(0 -21)">
				<path
					d="M-17 6Q-35 12-38-2Q-29 4-19-7M-19-7Q-13-18 4-14L9-24l8 13 11-4-2 17-15 6-8-3L-2 15h-9l3-11-8 4-4 7h-8l9-14Z"
					fill="#ffb76f"
					stroke="#251811"
					stroke-width="2"
				/>
				<path d="M10 2l16-5-4 10-11 3-7-5Z" fill="#fff1d8" />
				<circle cx="18" cy="-5" r="2" fill="#1b1411" />
			</g>
		</g>
	</svg>
</Lamina>
