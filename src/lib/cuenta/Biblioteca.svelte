<!-- La biblioteca: cada juego con sus logros. Con todos, el juego se viste de platino. -->
<script lang="ts">
	import { catalogo } from './catalogo.ts';
	import type { Ficha } from './cuentas.ts';

	let { cuenta, ventas }: { cuenta: Ficha; ventas: Record<string, { precio: string; pronto: boolean }> } = $props();

	const filas = $derived(
		catalogo.map((j) => {
			const tengo = cuenta.logros[j.id] ?? [];
			const suyo = cuenta.juegos.includes(j.id);
			const bolsa = cuenta.monederos?.[j.id];
			const cosas = (bolsa?.cosas ?? []).flatMap((id) => j.monedero?.cosas.find((c) => c.id === id)?.nombre ?? []);
			const pases = (j.monedero?.pases ?? []).filter((p) => bolsa?.cosas.includes(p.id)).map((p) => p.nombre);
			return { ...j, bolsa, cosas, pases, tengo, suyo, platino: !!j.logros && tengo.length === j.logros.length, falta: !suyo && !!ventas[j.id] };
		})
	);
</script>

<ul class="biblioteca">
	{#each filas as j (j.id)}
		<li class={{ platino: j.platino }}>
			<img class={{ pixel: j.pixel }} src={j.imagen} alt="" width="640" height="360" loading="lazy" decoding="async" />
			<div class="datos">
				<h3>{j.nombre}{#if j.suyo || j.falta}<span class={{ suyo: j.suyo }}>{j.suyo ? 'Juego completo' : 'Demo gratis'}</span>{/if}</h3>
				<p>{j.nota}</p>
				{#if j.bolsa && j.monedero}
					<p class="bolsa"><b>{j.bolsa.saldo} {j.monedero.moneda[j.bolsa.saldo === 1 ? 0 : 1]}</b>{#if j.cosas.length}<br />Tus {j.monedero.que}: {j.cosas.join(', ')}.{/if}{#if j.pases.length}<br />Tus pases: {j.pases.join(', ')}.{/if}</p>
				{/if}
				<div class="fila">
					<a class="boton principal" href={j.jugar} rel="external">Jugar<span class="solo-lectores"> {j.nombre}</span></a>
					{#if j.bolsa}<a class="boton" href="{j.jugar}?tienda" rel="external">Ir a la tienda</a>{/if}
					{#if j.falta && ventas[j.id].pronto}<span class="pronto">Juego completo: muy pronto</span>
					{:else if j.falta}<a class="boton" href="?comprar={j.id}" data-sveltekit-reload>Comprar por {ventas[j.id].precio}</a>{/if}
				</div>
			</div>
			{#if j.logros}
				<details>
					<summary>
						{#if j.platino}<b>Platino</b>{:else}Logros{/if}
						<span class="cuenta">{j.tengo.length} de {j.logros.length}</span>
						<progress max={j.logros.length} value={j.tengo.length} aria-hidden="true"></progress>
					</summary>
					<ul class="logros">
						{#each j.logros.toSorted((a, b) => +j.tengo.includes(b.id) - +j.tengo.includes(a.id)) as l (l.id)}
							{const ganado = $derived(j.tengo.includes(l.id))}
							<li class={{ ganado }}>
								<svg viewBox="0 0 12 12" aria-hidden="true"><path d={ganado ? 'M2 1h8v1h2v3h-2v1H9v1H7v2h2v2H3V9h2V7H3V6H2V5H0V2h2zM1 3v1h1V3zM10 3v1h1V3z' : 'M4 1h4v1h1v3h1v6H2V5h1V2h1zM5 3v2h2V3z'} /></svg>
								<div><b>{l.nombre}</b><span>{l.nota}</span></div>
								<em>{ganado ? 'Logrado' : 'Falta'}</em>
							</li>
						{/each}
					</ul>
				</details>
			{/if}
		</li>
	{/each}
</ul>

<style>
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.biblioteca {
		display: grid;
		gap: 1rem;
	}
	.biblioteca > li {
		display: grid;
		grid-template-columns: minmax(0, 15rem) minmax(0, 1fr);
		border-radius: 1rem;
		background: var(--superficie);
		overflow: hidden;
	}
	.platino {
		background: linear-gradient(120deg, #39435a, #232a3c 45%, #4a5875);
		box-shadow: inset 0 0 0 2px #c9d8f0;
	}
	img {
		width: 100%;
		height: 100%;
		min-height: 9rem;
		object-fit: cover;
	}
	.pixel {
		image-rendering: pixelated;
	}
	.datos {
		padding: 1.1rem 1.25rem;
	}
	h3 {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem 0.75rem;
		margin: 0;
		font-family: var(--fuente-titulo);
		font-size: 1.6rem;
		line-height: 1.1;
		letter-spacing: -0.02em;
	}
	h3 span {
		padding: 0.25rem 0.6rem;
		border-radius: 0.4rem;
		background: var(--borde);
		color: var(--texto-suave);
		font: 600 0.88rem/1.2 var(--fuente-texto, system-ui, sans-serif);
		letter-spacing: 0;
	}
	h3 .suyo {
		background: #1d3f3a;
		color: var(--menta);
	}
	.datos p {
		margin: 0.3rem 0 0.9rem;
		color: var(--texto-suave);
	}
	.datos .bolsa {
		color: var(--texto);
	}
	.bolsa b {
		color: var(--menta);
		font-variant-numeric: tabular-nums;
	}
	.pronto {
		align-self: center;
		color: var(--texto-suave);
	}
	.fila {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
	}
	details {
		grid-column: 1 / -1;
		border-top: 1px solid var(--borde);
	}
	.platino details {
		border-color: #c9d8f055;
	}
	summary {
		display: grid;
		grid-template-columns: auto auto minmax(0, 1fr);
		align-items: center;
		gap: 0.75rem;
		min-height: 3rem;
		padding: 0 1.25rem;
		cursor: pointer;
		font-weight: 600;
	}
	summary:focus-visible {
		outline-offset: -4px;
	}
	.platino summary b {
		color: #e4eeff;
	}
	.cuenta {
		color: var(--texto-suave);
		font-weight: 400;
		font-variant-numeric: tabular-nums;
	}
	progress {
		appearance: none;
		width: 100%;
		height: 0.4rem;
		border: 0;
		border-radius: 1rem;
		overflow: hidden;
		background: var(--borde);
	}
	progress::-webkit-progress-bar {
		background: var(--borde);
	}
	progress::-webkit-progress-value {
		background: var(--violeta-claro);
	}
	progress::-moz-progress-bar {
		background: var(--violeta-claro);
	}
	.platino progress::-webkit-progress-value {
		background: #c9d8f0;
	}
	.platino progress::-moz-progress-bar {
		background: #c9d8f0;
	}
	.logros {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(18rem, 100%), 1fr));
		gap: 0.6rem;
		padding: 0.25rem 1.25rem 1.1rem;
	}
	.logros li {
		display: grid;
		grid-template-columns: 1.9rem minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.75rem;
		padding: 0.7rem 0.85rem;
		border: 2px dashed #4b3f66;
		border-radius: 0.7rem;
		color: var(--texto-tenue);
		line-height: 1.35;
	}
	.logros div {
		display: grid;
	}
	.logros span {
		font-size: 0.95rem;
	}
	.logros em {
		font-size: 0.88rem;
		font-style: normal;
		font-weight: 600;
	}
	.logros svg {
		width: 1.9rem;
		height: 1.9rem;
		fill: #6f6190;
		fill-rule: evenodd;
		shape-rendering: crispEdges;
	}
	.logros .ganado {
		border: 2px solid var(--menta);
		background: #1d3f3a;
		color: #fff;
	}
	.ganado b,
	.ganado em {
		color: var(--menta);
	}
	.logros .ganado svg {
		fill: var(--menta);
	}
	@media (max-width: 34rem) {
		.biblioteca > li {
			grid-template-columns: minmax(0, 1fr);
		}
		img {
			aspect-ratio: 21 / 9;
			min-height: 0;
		}
	}
</style>
