<!--
	El emblema de Recreo: la campana que suena cuando toca salir a jugar, con el botón de jugar
	adentro. Hermano del de ESSIA (mismo trazo de luz, mismos arcos), con el lila y el cian de Nini.
	Es marca de Ricardo A. Sanjur G. y no entra en la licencia del código.
-->
<script lang="ts">
	const uid = $props.id();
</script>

<svg viewBox="0 0 320 276" role="img" aria-label="Emblema de Recreo: una campana con el botón de jugar" xmlns="http://www.w3.org/2000/svg">
	<defs>
		<radialGradient id={`brillo-${uid}`} cx="50%" cy="50%" r="50%">
			<stop offset="0%" stop-color="#fff1cf" stop-opacity="0.8" />
			<stop offset="24%" stop-color="#f6bf5e" stop-opacity="0.4" />
			<stop offset="62%" stop-color="#9058ff" stop-opacity="0.22" />
			<stop offset="100%" stop-color="#0e091d" stop-opacity="0" />
		</radialGradient>
		<linearGradient id={`luz-${uid}`} gradientUnits="userSpaceOnUse" x1="92" y1="60" x2="228" y2="160">
			<stop offset="0%" stop-color="#a65bff" />
			<stop offset="32%" stop-color="#eda6ff" />
			<stop offset="52%" stop-color="#fff5ff" />
			<stop offset="74%" stop-color="#7df0ff" />
			<stop offset="100%" stop-color="#8b52ff" />
		</linearGradient>
		<linearGradient id={`arco-${uid}`} gradientUnits="userSpaceOnUse" x1="44" y1="0" x2="276" y2="0">
			<stop offset="0%" stop-color="#7e48e8" stop-opacity="0.06" />
			<stop offset="24%" stop-color="#a675ff" stop-opacity="0.7" />
			<stop offset="50%" stop-color="#ffd482" stop-opacity="0.95" />
			<stop offset="76%" stop-color="#a675ff" stop-opacity="0.7" />
			<stop offset="100%" stop-color="#7e48e8" stop-opacity="0.06" />
		</linearGradient>
		<linearGradient id={`oro-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
			<stop offset="0%" stop-color="#fff4da" />
			<stop offset="100%" stop-color="#f3b64f" />
		</linearGradient>
	</defs>

	<circle cx="160" cy="104" r="106" fill={`url(#brillo-${uid})`} />
	<path d="M 44 112 A 118 102 0 0 1 276 112" fill="none" stroke={`url(#arco-${uid})`} stroke-width="1.4" />

	<!-- El sonido -->
	<g class="ondas" fill="none" stroke={`url(#luz-${uid})`} stroke-width="3" stroke-linecap="round">
		<path d="M 84 78 C 74 94, 74 116, 84 132" />
		<path d="M 66 68 C 50 92, 50 118, 66 142" opacity="0.5" />
		<path d="M 236 78 C 246 94, 246 116, 236 132" />
		<path d="M 254 68 C 270 92, 270 118, 254 142" opacity="0.5" />
	</g>

	<g class="campana" fill="none" stroke-linecap="round" stroke-linejoin="round">
		<circle cx="160" cy="29" r="8" stroke={`url(#luz-${uid})`} stroke-width="3" />
		<path class="badajo" d="M 144 153 C 144 175, 176 175, 176 153" fill="#f3c476" fill-opacity="0.25" stroke="#f6ca78" stroke-width="3" />
		<!-- El mismo contorno tres veces: resplandor, cinta y filo. -->
		<path d="M 160 38 C 127 38, 119 66, 117 98 C 116 121, 108 132, 98 146 C 95 151, 98 153, 103 153 H 217 C 222 153, 225 151, 222 146 C 212 132, 204 121, 203 98 C 201 66, 193 38, 160 38 Z" fill="rgba(176, 126, 255, 0.14)" stroke={`url(#luz-${uid})`} stroke-width="9" opacity="0.34" />
		<path d="M 160 38 C 127 38, 119 66, 117 98 C 116 121, 108 132, 98 146 C 95 151, 98 153, 103 153 H 217 C 222 153, 225 151, 222 146 C 212 132, 204 121, 203 98 C 201 66, 193 38, 160 38 Z" stroke={`url(#luz-${uid})`} stroke-width="3.4" />
		<path d="M 129 98 C 131 70, 138 51, 158 49" stroke="#f0dcff" stroke-width="1.6" opacity="0.6" />
		<!-- Jugar -->
		<path d="M 146 77 L 186 100 L 146 123 Z" fill="#f3c476" stroke="#f3c476" stroke-width="14" opacity="0.22" />
		<path d="M 146 77 L 186 100 L 146 123 Z" fill={`url(#oro-${uid})`} stroke={`url(#oro-${uid})`} stroke-width="5" />
	</g>

	<!-- RECREO -->
	<g fill="none" stroke="#faf5ff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" transform="translate(27, 192)">
		<path d="M 2 38 V 4 H 19 C 29 4, 33 8, 33 14 C 33 20, 29 24, 19 24 H 2 M 19 24 L 34 38" />
		<path d="M 78 4 H 63 C 52 4, 47 11, 47 21 C 47 31, 52 38, 63 38 H 78 M 49 21 H 74" />
		<path d="M 124 4 H 109 C 98 4, 93 11, 93 21 C 93 31, 98 38, 109 38 H 124" />
		<path d="M 139 38 V 4 H 156 C 166 4, 170 8, 170 14 C 170 20, 166 24, 156 24 H 139 M 156 24 L 171 38" />
		<path d="M 215 4 H 200 C 189 4, 184 11, 184 21 C 184 31, 189 38, 200 38 H 215 M 186 21 H 211" />
		<path d="M 247 4 C 236 4, 230 11, 230 21 C 230 31, 236 38, 247 38 C 258 38, 264 31, 264 21 C 264 11, 258 4, 247 4 Z" />
	</g>
	<path d="M 274 203 L 276.4 210.6 L 284 213 L 276.4 215.4 L 274 223 L 271.6 215.4 L 264 213 L 271.6 210.6 Z" fill="#f6ca78" />

	<path d="M 86 246 A 108 72 0 0 0 234 246" fill="none" stroke={`url(#arco-${uid})`} stroke-width="1.4" />
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}

	.campana {
		transform-origin: 160px 29px;
		transform: rotate(-7deg);
	}

	.badajo {
		transform-origin: 160px 60px;
		transform: rotate(7deg);
	}

	/* Suena un momento y descansa: es una campana, no una alarma. */
	@media (prefers-reduced-motion: no-preference) {
		.campana {
			animation: suena 7s ease-in-out infinite;
		}
		.badajo {
			animation: golpea 7s ease-in-out infinite;
		}
		.ondas {
			animation: ondas 7s ease-in-out infinite;
		}
	}

	@keyframes suena {
		0%, 30%, 100% { transform: rotate(-7deg); }
		4%, 12%, 20% { transform: rotate(9deg); }
		8%, 16% { transform: rotate(-10deg); }
		25% { transform: rotate(-4deg); }
	}

	@keyframes golpea {
		0%, 30%, 100% { transform: rotate(7deg); }
		5%, 13%, 21% { transform: rotate(-12deg); }
		9%, 17% { transform: rotate(12deg); }
	}

	@keyframes ondas {
		0%, 30%, 100% { opacity: 0.55; }
		6%, 14%, 22% { opacity: 1; }
		10%, 18% { opacity: 0.6; }
	}
</style>
