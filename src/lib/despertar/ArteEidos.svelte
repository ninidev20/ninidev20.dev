<!-- 02 · ESSIA/Eidos: un lienzo de dos columnas que se dibuja trazo a trazo. No es el editor. -->
<script lang="ts">
	import Lamina from './Lamina.svelte';
	import { trazos } from './movimiento';
</script>

<Lamina rotulo="LIENZO / EIDOS" pie="TRAZO → BLOQUE → PÁGINA" gesto={trazos} fondo="#211836">
	<svg viewBox="0 0 500 300" focusable="false">
		<g fill="none" stroke="#c0a2ff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
			<rect data-trazo pathLength="1" x="73" y="52" width="354" height="204" rx="16" />
			<path data-trazo pathLength="1" d="M73 90H427M90 72h4m10 0h4m10 0h4" />
			<rect data-trazo pathLength="1" x="97" y="110" width="132" height="119" rx="10" />
			<path
				data-trazo
				pathLength="1"
				d="M107 203l35-33 24 20 20-20 34 32M253 125h145m-145 17h104m-104 23h130m-130 13h112"
			/>
			<rect data-trazo pathLength="1" x="253" y="194" width="90" height="29" rx="8" />
		</g>
		<g data-relleno>
			<rect x="254.25" y="195.25" width="87.5" height="26.5" rx="7" fill="#784cdd" />
			<g fill="#d7baff">
				<circle cx="178" cy="144" r="8" />
				<path d="M345 205l28 11-11 4-4 11Z" />
			</g>
		</g>
	</svg>
</Lamina>
