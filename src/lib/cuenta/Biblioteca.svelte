<!-- La biblioteca: cada juego con sus logros. Con todos, el juego se viste de platino. -->
<script lang="ts">
	import { catalogo } from './catalogo.ts';
	import type { Ficha } from './cuentas.ts';

	let { cuenta, ventas }: { cuenta: Ficha; ventas: Record<string, { precio: string }> } = $props();

	const filas = $derived(
		catalogo.map((j) => {
			const tengo = cuenta.logros[j.id] ?? [];
			const suyo = cuenta.juegos.includes(j.id);
			return { ...j, tengo, suyo, platino: !!j.logros && tengo.length === j.logros.length, falta: !suyo && !!ventas[j.id] };
		})
	);
</script>

<ul class="biblioteca">
	{#each filas as j (j.id)}
		<li class={{ platino: j.platino }}>
			<img class={{ pixel: j.pixel }} src={j.imagen} alt="" width="640" height="360" loading="lazy" decoding="async" />
			<div class="datos">
				<h3>{j.nombre}</h3>
				<p>{j.falta ? `Demo gratis · Completo por ${ventas[j.id].precio}` : j.suyo ? 'Comprado' : j.nota}</p>
				<div class="fila">
					<a class="boton principal" href={j.jugar} rel="external">Jugar<span class="solo-lectores"> {j.nombre}</span></a>
					{#if j.falta}<a class="boton" href="?comprar={j.id}" data-sveltekit-reload>Comprar</a>{/if}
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
						{#each j.logros as l (l.id)}
							<li class={{ ganado: j.tengo.includes(l.id) }}>
								<b>{l.nombre}</b><span>{l.nota}</span>
								{#if j.tengo.includes(l.id)}<span class="solo-lectores">Ganado</span>{/if}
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
		margin: 0;
		font-family: var(--fuente-titulo);
		font-size: 1.6rem;
		line-height: 1.1;
		letter-spacing: -0.02em;
	}
	.datos p {
		margin: 0.3rem 0 0.9rem;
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
		grid-template-columns: repeat(auto-fit, minmax(min(15rem, 100%), 1fr));
		gap: 0.15rem 1.5rem;
		padding: 0.25rem 1.25rem 1.1rem;
	}
	.logros li {
		display: grid;
		padding: 0.5rem 0;
		color: var(--texto-tenue);
		line-height: 1.4;
	}
	.logros span {
		font-size: 0.95rem;
	}
	.ganado b {
		color: var(--menta);
	}
	.ganado span {
		color: var(--texto-suave);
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
