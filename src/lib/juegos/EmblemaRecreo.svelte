<!--
	El emblema de Recreo: la campana de mano de la escuela, con el botón de jugar adentro y una
	estrella que la hace sonar. Diseño de Arais, elegido por Ricardo el 2026-12-28 y redibujado
	aquí como SVG. Es marca de Ricardo A. Sanjur G. y no entra en la licencia del código.
-->
<script lang="ts">
	const uid = $props.id();
</script>

<svg viewBox="0 -8 320 296" role="img" aria-label="Emblema de Recreo: una campana de mano con el botón de jugar" xmlns="http://www.w3.org/2000/svg">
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
		<linearGradient id={`cinta-${uid}`} gradientUnits="userSpaceOnUse" x1="112" y1="180" x2="236" y2="100">
			<stop offset="0%" stop-color="#c77dff" />
			<stop offset="45%" stop-color="#b98cff" />
			<stop offset="100%" stop-color="#7f9cff" />
		</linearGradient>
		<linearGradient id={`arco-${uid}`} gradientUnits="userSpaceOnUse" x1="44" y1="0" x2="276" y2="0">
			<stop offset="0%" stop-color="#7e48e8" stop-opacity="0.06" />
			<stop offset="24%" stop-color="#a675ff" stop-opacity="0.7" />
			<stop offset="50%" stop-color="#ffd482" stop-opacity="0.95" />
			<stop offset="76%" stop-color="#a675ff" stop-opacity="0.7" />
			<stop offset="100%" stop-color="#7e48e8" stop-opacity="0.06" />
		</linearGradient>
		<radialGradient id={`chispa-${uid}`}>
			<stop offset="0%" stop-color="#f6bf5e" stop-opacity="0.5" />
			<stop offset="100%" stop-color="#f6bf5e" stop-opacity="0" />
		</radialGradient>
		<linearGradient id={`oro-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
			<stop offset="0%" stop-color="#fff4da" />
			<stop offset="100%" stop-color="#f3b64f" />
		</linearGradient>
	</defs>

	<circle cx="160" cy="104" r="106" fill={`url(#brillo-${uid})`} />
	<path d="M 40 110 A 121 112 0 0 1 280 110" fill="none" stroke={`url(#arco-${uid})`} stroke-width="1.4" />

	<!-- El sonido -->
	<g class="ondas" fill="none" stroke-width="3" stroke-linecap="round">
		<g stroke="#b57bff">
			<path d="M 95 92 C 85 104, 84 117, 91 129" />
			<path d="M 82 82 C 65 100, 65 119, 79 138" />
		</g>
		<g stroke="#83b6ff">
			<path d="M 232 84 C 242 92, 246 102, 242 115" />
			<path d="M 243 73 C 258 85, 263 103, 256 121" />
		</g>
	</g>

	<g class="campana" fill="none" stroke-linecap="round" stroke-linejoin="round">
		<!-- Mango -->
		<path d="M 146 60 C 138 50, 122 42, 124 31 C 126 21, 143 20, 148 31 C 151 40, 149 50, 151 58" stroke="#b98cff" stroke-width="7" opacity="0.4" />
		<path d="M 146 60 C 138 50, 122 42, 124 31 C 126 21, 143 20, 148 31 C 151 40, 149 50, 151 58" stroke="#ffd3bd" stroke-width="2.6" />
		<!-- Cuerpo: resplandor, contorno y brillo -->
		<path d="M 139 70 C 128 78, 125 96, 124.5 112 C 124 134, 122 150, 115 168 C 112.5 178, 126 180, 141 176.5 C 165 172, 205 158, 224 146 C 235 139, 239 132, 234 127.5 C 222 122, 214 112, 207 100 C 197 80, 184 64, 163 65" fill="rgba(176, 126, 255, 0.13)" stroke={`url(#luz-${uid})`} stroke-width="8" opacity="0.38" />
		<path d="M 139 70 C 128 78, 125 96, 124.5 112 C 124 134, 122 150, 115 168 C 112.5 178, 126 180, 141 176.5 C 165 172, 205 158, 224 146 C 235 139, 239 132, 234 127.5 C 222 122, 214 112, 207 100 C 197 80, 184 64, 163 65" stroke={`url(#cinta-${uid})`} stroke-width="3.2" />
		<path d="M 148 80 C 138 88, 135 104, 135 118 C 135 130, 134 139, 131 149" stroke="#e3b8ff" stroke-width="1.6" opacity="0.55" />
		<ellipse cx="150" cy="65" rx="12.5" ry="4.2" transform="rotate(-14 150 65)" fill="#2a1a44" stroke="#ffc9a8" stroke-width="2.6" />
		<!-- Badajo: la estrella -->
		<g class="badajo">
			<path d="M 178 146 L 189 166" stroke="#ffd9b0" stroke-width="3" />
			<circle cx="191" cy="173" r="34" fill={`url(#chispa-${uid})`} />
			<path d="M 187 153 L 195 167 L 211 168 L 198 177 L 200 193 L 189 181 L 174 184 L 183 172 Z" fill={`url(#oro-${uid})`} stroke="#f6c97c" stroke-width="1.5" />
		</g>
		<!-- Boca de la campana -->
		<ellipse cx="175" cy="151.5" rx="62" ry="15.5" transform="rotate(-20 175 151.5)" stroke={`url(#luz-${uid})`} stroke-width="3.6" />
		<!-- Jugar -->
		<g transform="rotate(-9 171 106)">
			<path d="M 158 90 L 192 105 L 163 125 Z" fill="#f3c476" stroke="#f3c476" stroke-width="14" opacity="0.2" />
			<path d="M 158 90 L 192 105 L 163 125 Z" fill={`url(#oro-${uid})`} stroke={`url(#oro-${uid})`} stroke-width="5" />
		</g>
	</g>

	<!-- RECREO -->
	<g fill="none" stroke="#faf5ff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" transform="translate(27, 205)">
		<path d="M 2 38 V 4 H 19 C 29 4, 33 8, 33 14 C 33 20, 29 24, 19 24 H 2 M 19 24 L 34 38" />
		<path d="M 78 4 H 63 C 52 4, 47 11, 47 21 C 47 31, 52 38, 63 38 H 78 M 49 21 H 74" />
		<path d="M 124 4 H 109 C 98 4, 93 11, 93 21 C 93 31, 98 38, 109 38 H 124" />
		<path d="M 139 38 V 4 H 156 C 166 4, 170 8, 170 14 C 170 20, 166 24, 156 24 H 139 M 156 24 L 171 38" />
		<path d="M 215 4 H 200 C 189 4, 184 11, 184 21 C 184 31, 189 38, 200 38 H 215 M 186 21 H 211" />
		<path d="M 247 4 C 236 4, 230 11, 230 21 C 230 31, 236 38, 247 38 C 258 38, 264 31, 264 21 C 264 11, 258 4, 247 4 Z" />
	</g>
	<path d="M 274 216 L 276.4 223.6 L 284 226 L 276.4 228.4 L 274 236 L 271.6 228.4 L 264 226 L 271.6 223.6 Z" fill="#f6ca78" />

	<path d="M 86 257 A 108 72 0 0 0 234 257" fill="none" stroke={`url(#arco-${uid})`} stroke-width="1.4" />
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}

	.campana {
		transform-origin: 138px 30px;
	}

	.badajo {
		transform-origin: 176px 142px;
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
		0%, 30%, 100% { transform: rotate(0deg); }
		4%, 12%, 20% { transform: rotate(9deg); }
		8%, 16% { transform: rotate(-6deg); }
		25% { transform: rotate(2deg); }
	}

	@keyframes golpea {
		0%, 30%, 100% { transform: rotate(0deg); }
		5%, 13%, 21% { transform: rotate(-24deg); }
		9%, 17% { transform: rotate(20deg); }
	}

	@keyframes ondas {
		0%, 30%, 100% { opacity: 0.7; }
		6%, 14%, 22% { opacity: 1; }
		10%, 18% { opacity: 0.6; }
	}
</style>
