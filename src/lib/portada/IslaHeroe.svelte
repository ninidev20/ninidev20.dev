<!--
	Una islita de Myria que se arma bloque a bloque debajo de Nini, en la bienvenida. Es SVG
	isométrico generado en el prerender (sin Three ni red): se ve al instante y las piezas caen con
	CSS. Con movimiento reducido aparece ya armada.
-->
<script lang="ts">
	type Material = 'pasto' | 'tierra' | 'roca' | 'tronco' | 'hojas' | 'mostaza' | 'agua' | 'coral';

	/** Colores de cada material: arriba, lado izquierdo y lado derecho (como el sol de Myria). */
	const COLORES: Record<Material, [string, string, string]> = {
		pasto: ['#7cc85a', '#5b8a3c', '#4a7432'],
		tierra: ['#9a6a44', '#7d5435', '#66432a'],
		roca: ['#8d86a6', '#6c6588', '#585273'],
		tronco: ['#a8744a', '#86593a', '#6d482f'],
		hojas: ['#64b85a', '#468a42', '#3a7337'],
		mostaza: ['#f1c75b', '#c99a35', '#a87e2a'],
		agua: ['#6ad0c6', '#3fa39b', '#338781'],
		coral: ['#ff8a7a', '#d8665a', '#b9534a']
	};

	/** Medidas del cubo en pantalla (unidades del viewBox). */
	const AN = 26;
	const AL = 13;
	const ALTO = 15;

	type Cubo = { x: number; y: number; z: number; m: Material; orden: number };

	function armar(): Cubo[] {
		const lista: Omit<Cubo, 'orden'>[] = [];
		const capa = (radio: number, z: number, m: Material) => {
			for (let x = -3; x <= 3; x++)
				for (let y = -3; y <= 3; y++) if (Math.hypot(x, y * 1.05) <= radio) lista.push({ x, y, z, m });
		};
		// De abajo hacia arriba, en el orden en que se arma.
		capa(1.1, -3, 'roca');
		capa(1.9, -2, 'tierra');
		capa(2.7, -1, 'tierra');
		capa(3.05, 0, 'pasto');
		// Un estanque, un árbol, dos bloques y una bandera.
		for (const [x, y] of [
			[-2, 1],
			[-1, 2]
		] as const) {
			const i = lista.findIndex((c) => c.x === x && c.y === y && c.z === 0);
			if (i >= 0) lista[i].m = 'agua';
		}
		lista.push({ x: 1, y: -1, z: 1, m: 'tronco' }, { x: 1, y: -1, z: 2, m: 'tronco' });
		for (const [x, y] of [
			[0, -1],
			[2, -1],
			[1, -2],
			[1, 0],
			[1, -1]
		] as const)
			lista.push({ x, y, z: x === 1 && y === -1 ? 4 : 3, m: 'hojas' });
		lista.push({ x: 1, y: -1, z: 3, m: 'hojas' });
		lista.push({ x: -1, y: -1, z: 1, m: 'mostaza' }, { x: -2, y: -1, z: 1, m: 'mostaza' }, { x: -2, y: -1, z: 2, m: 'mostaza' });
		lista.push({ x: 2, y: 1, z: 1, m: 'coral' });
		const conOrden = lista.map((c, orden) => ({ ...c, orden }));
		// Se pinta de atrás hacia adelante y de abajo hacia arriba.
		return conOrden.sort((a, b) => a.x + a.y - (b.x + b.y) || a.z - b.z || a.x - b.x);
	}

	const cubos = armar();
	const pantalla = (c: Cubo) => ({ px: (c.x - c.y) * AN, py: (c.x + c.y) * AL - c.z * ALTO });
	const xs = cubos.map((c) => pantalla(c).px);
	const ys = cubos.map((c) => pantalla(c).py);
	const caja = {
		x: Math.min(...xs) - AN - 2,
		y: Math.min(...ys) - AL - 2,
		w: Math.max(...xs) - Math.min(...xs) + AN * 2 + 4,
		h: Math.max(...ys) - Math.min(...ys) + AL * 2 + ALTO + 4
	};
	const materiales = Object.keys(COLORES) as Material[];
</script>

<svg
	class="isla-heroe"
	viewBox="{caja.x} {caja.y} {caja.w} {caja.h}"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		{#each materiales as m (m)}
			<g id="cubo-{m}">
				<path d="M0 {-AL}L{AN} 0L0 {AL}L{-AN} 0Z" fill={COLORES[m][0]} />
				<path d="M{-AN} 0L0 {AL}L0 {AL + ALTO}L{-AN} {ALTO}Z" fill={COLORES[m][1]} />
				<path d="M{AN} 0L0 {AL}L0 {AL + ALTO}L{AN} {ALTO}Z" fill={COLORES[m][2]} />
			</g>
		{/each}
	</defs>
	<g class="flota">
		{#each cubos as c (c.orden)}
			{@const p = pantalla(c)}
			<use href="#cubo-{c.m}" x={p.px} y={p.py} style:--i={c.orden} />
		{/each}
	</g>
</svg>

<style>
	.isla-heroe {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
		filter: drop-shadow(0 1.2rem 1.4rem #0008);
	}

	@media (prefers-reduced-motion: no-preference) {
		use {
			animation: caer 620ms var(--curva-nini, cubic-bezier(0.16, 1, 0.3, 1)) calc(120ms + var(--i) * 20ms) both;
		}

		.flota {
			animation: flotar 7s ease-in-out 2.6s infinite;
		}
	}

	@keyframes caer {
		from {
			opacity: 0;
			transform: translateY(-46px);
		}
	}

	@keyframes flotar {
		50% {
			transform: translateY(-6px);
		}
	}
</style>
