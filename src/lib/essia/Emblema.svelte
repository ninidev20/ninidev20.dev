<!-- El emblema de ESSIA. Es marca de Ricardo A. Sanjur G. y no entra en la licencia del código. -->
<script lang="ts">
	const uid = $props.id();
</script>

<svg
	class="emblem-hero"
	viewBox="0 0 320 276"
	role="img"
	aria-label="Emblema luminoso de ESSIA"
	xmlns="http://www.w3.org/2000/svg"
>
	<defs>
		<radialGradient id={`core-glow-${uid}`} cx="50%" cy="44%" r="48%">
			<stop offset="0%" stop-color="#fff8e4" stop-opacity="0.92" />
			<stop offset="24%" stop-color="#f6bf5e" stop-opacity="0.52" />
			<stop offset="62%" stop-color="#9058ff" stop-opacity="0.2" />
			<stop offset="100%" stop-color="#0e091d" stop-opacity="0" />
		</radialGradient>
		<linearGradient id={`ribbon-main-${uid}`} x1="5%" y1="30%" x2="95%" y2="70%">
			<stop offset="0%" stop-color="#9e63ff" />
			<stop offset="28%" stop-color="#f6c168" />
			<stop offset="50%" stop-color="#fff5dc" />
			<stop offset="72%" stop-color="#f4b757" />
			<stop offset="100%" stop-color="#8b52ff" />
		</linearGradient>
		<linearGradient id={`ribbon-silk-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
			<stop offset="0%" stop-color="#d7bfff" stop-opacity="0.92" />
			<stop offset="50%" stop-color="#9b5cff" stop-opacity="0.86" />
			<stop offset="100%" stop-color="#f5bd63" stop-opacity="0.92" />
		</linearGradient>
		<linearGradient id={`halo-arc-${uid}`} x1="0%" y1="50%" x2="100%" y2="50%">
			<stop offset="0%" stop-color="#7e48e8" stop-opacity="0.06" />
			<stop offset="24%" stop-color="#a675ff" stop-opacity="0.68" />
			<stop offset="50%" stop-color="#ffd482" stop-opacity="0.95" />
			<stop offset="76%" stop-color="#a675ff" stop-opacity="0.68" />
			<stop offset="100%" stop-color="#7e48e8" stop-opacity="0.06" />
		</linearGradient>
	</defs>

	<!-- Resplandor ambiental central -->
	<circle class="emblem-pulse" cx="160" cy="116" r="108" fill={`url(#core-glow-${uid})`} />

	<!-- Arco orbital superior -->
	<path
		d="M 44 112 A 118 102 0 0 1 276 112"
		fill="none"
		stroke={`url(#halo-arc-${uid})`}
		stroke-width="1.4"
	/>

	<!-- Eje vertical dorado -->
	<line
		x1="160"
		y1="12"
		x2="160"
		y2="178"
		stroke="#f3c476"
		stroke-opacity="0.5"
		stroke-width="1"
	/>

	<!-- Pétalo / llama superior entrelazada -->
	<path
		d="M 160 34 C 147 66, 118 80, 134 116 C 143 136, 177 136, 186 116 C 202 80, 173 66, 160 34 Z"
		fill="rgba(176, 126, 255, 0.09)"
		stroke={`url(#ribbon-silk-${uid})`}
		stroke-width="2.3"
	/>
	<path
		d="M 160 42 C 151 70, 132 84, 146 114 C 154 130, 166 130, 174 114 C 188 84, 169 70, 160 42 Z"
		fill="none"
		stroke={`url(#ribbon-main-${uid})`}
		stroke-width="1.4"
		stroke-opacity="0.88"
	/>

	<!-- Cintas de seda en infinito -->
	<path
		d="M 160 116 C 122 78, 56 78, 56 116 C 56 154, 122 154, 160 116 C 198 78, 264 78, 264 116 C 264 154, 198 154, 160 116 Z"
		fill="rgba(157, 107, 255, 0.1)"
		stroke={`url(#ribbon-main-${uid})`}
		stroke-width="7.5"
		stroke-linecap="round"
		opacity="0.34"
	/>
	<path
		d="M 160 116 C 120 72, 50 82, 54 118 C 58 152, 124 148, 160 116 C 196 84, 262 80, 266 114 C 270 150, 200 160, 160 116 Z"
		fill="none"
		stroke={`url(#ribbon-silk-${uid})`}
		stroke-width="2.1"
	/>
	<path
		d="M 160 116 C 126 86, 64 86, 64 116 C 64 146, 126 146, 160 116 C 194 86, 256 86, 256 116 C 256 146, 194 146, 160 116 Z"
		fill="none"
		stroke={`url(#ribbon-main-${uid})`}
		stroke-width="2.7"
	/>

	<!-- Cierre curvo inferior del lazo -->
	<path
		d="M 118 134 C 134 164, 186 164, 202 134"
		fill="none"
		stroke={`url(#ribbon-main-${uid})`}
		stroke-width="1.9"
		opacity="0.82"
	/>

	<!-- Núcleo solar incandescente -->
	<circle cx="160" cy="116" r="12" fill="#f3c476" opacity="0.42" />
	<path
		d="M160 97 L163.5 112.5 L179 116 L163.5 119.5 L160 135 L156.5 119.5 L141 116 L156.5 112.5 Z"
		fill="#fff9eb"
	/>

	<!-- Wordmark ESSIΛ -->
	<g
		fill="none"
		stroke="#faf5ec"
		stroke-width="5"
		stroke-linecap="round"
		stroke-linejoin="round"
		transform="translate(36, 192)"
	>
		<path d="M 36 4 H 18 C 7 4, 2 11, 2 21 C 2 31, 7 38, 18 38 H 36 M 4 21 H 31" />
		<path
			d="M 88 6 H 66 C 57 6, 53 10, 53 15 C 53 20, 57 21, 72 21 C 87 21, 91 24, 91 30.5 C 91 36, 85 38, 75 38 H 53"
		/>
		<path
			d="M 142 6 H 120 C 111 6, 107 10, 107 15 C 107 20, 111 21, 126 21 C 141 21, 145 24, 145 30.5 C 145 36, 139 38, 129 38 H 107"
		/>
		<path d="M 170 4 V 38" />
		<path d="M 196 38 L 218 4 L 240 38" />
	</g>
	<path
		d="M 254 214 L 257 221 L 264 224 L 257 227 L 254 234 L 251 227 L 244 224 L 251 221 Z"
		fill="#f6ca78"
	/>

	<!-- Arco orbital inferior -->
	<path
		d="M 86 246 A 108 72 0 0 0 234 246"
		fill="none"
		stroke={`url(#halo-arc-${uid})`}
		stroke-width="1.4"
	/>
</svg>

<style>
	.emblem-hero {
		width: 100%;
		height: auto;
		margin-inline: auto;
		overflow: visible;
	}

	.emblem-pulse {
		transform-origin: 160px 116px;
	}

	@media (prefers-reduced-motion: no-preference) {
		.emblem-pulse {
			animation: essia-breathe 6s ease-in-out infinite;
		}
	}

	@keyframes essia-breathe {
		0%,
		100% {
			opacity: 0.78;
			transform: scale(0.98);
		}
		50% {
			opacity: 1;
			transform: scale(1.04);
		}
	}
</style>
