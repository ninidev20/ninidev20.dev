<!-- Cuánta gente juega cada juego. Solo la ve quien lleva NiniDev20: el servidor revisa su cuenta. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { numeros } from '#lib/cuenta/puente.ts';
	import { DIAS, MINIMO, ultimosDias, type Resumen } from '#lib/numeros/comun.ts';

	const EN_BARRAS = 14;
	let r = $state<Resumen | null>(null);
	let falla = $state('');
	let hora = $state('');

	const n = (x: number) => x.toLocaleString('es-PA');
	const fecha = (d: string, largo = false) => new Date(`${d}T12:00:00Z`).toLocaleDateString('es-PA', { weekday: largo ? 'short' : undefined, day: 'numeric', month: 'short', timeZone: 'UTC' });

	const dias = $derived(r ? ultimosDias(r.hoy, DIAS) : []);
	/** Los de más gente ahora van primero; con empate, los de más gente hoy. */
	const filas = $derived.by(() => {
		if (!r) return [];
		const de = new Map(r.dias.map((d) => [`${d.juego} ${d.dia}`, d]));
		return r.juegos
			.map((j) => {
				const porDia = dias.map((dia) => ({ dia, personas: 0, partidas: 0, ...de.get(`${j.id} ${dia}`) }));
				return { ...j, porDia, hoy: porDia.at(-1)! };
			})
			.sort((a, b) => b.ahora - a.ahora || b.hoy.personas - a.hoy.personas || b.partidas - a.partidas);
	});
	const ahora = $derived(filas.reduce((s, f) => s + f.ahora, 0));
	/** Todas las barras comparten medida: se puede comparar un juego con otro. */
	const alto = $derived(Math.max(1, ...filas.flatMap((f) => f.porDia.slice(-EN_BARRAS).map((d) => d.personas))));

	async function pedir() {
		try {
			r = await numeros();
			falla = '';
			hora = new Date().toLocaleTimeString('es-PA', { hour: 'numeric', minute: '2-digit' });
		} catch (e) {
			falla = (e as Error).message;
		}
	}
	onMount(() => {
		void pedir();
		const ver = () => r && document.visibilityState === 'visible' && void pedir();
		const cada = setInterval(ver, 60_000);
		document.addEventListener('visibilitychange', ver);
		return () => {
			clearInterval(cada);
			document.removeEventListener('visibilitychange', ver);
		};
	});
</script>

<svelte:head>
	<title>Cuánta gente juega · NiniDev20</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="pagina" aria-busy={!r && !falla}>
	<h1>Cuánta gente juega</h1>
	{#if !r}
		{#if falla}
			<p role="alert">{falla}</p>
			<p><a class="boton" href="/cuenta">Ir a tu cuenta</a></p>
		{:else}<p>Buscando los números…</p>{/if}
	{:else}
		<p class="ahora"><b>{n(ahora)}</b> {ahora === 1 ? 'persona jugando' : 'personas jugando'} ahora</p>
		<p class="nota">
			{falla ? `No se pudo actualizar: ${falla}` : `En los últimos cinco minutos. Visto a las ${hora}; se actualiza solo cada minuto.`}
		</p>
		{#if r.avisos >= r.tope}
			<p class="aviso" role="status">Hoy se llegó al tope de avisos y se dejó de contar para no gastar el cupo de las salas. Hoy hubo más gente que la que sale aquí.</p>
		{/if}

		<ul class="juegos">
			{#each filas as f (f.id)}
				<li>
					<div class="cabeza">
						<h2>{f.nombre}</h2>
						{#if f.id === 'pumzaka'}<p>Hoy por el enlace de YouTube · {r.youtube ?? 0}{r.youtube === 1000 ? '+' : ''} visitas que empezaron a jugar</p>{/if}
						<p class={{ vivo: f.ahora }}><b>{n(f.ahora)}</b> ahora</p>
					</div>
					{#if f.desde}
						<dl>
							<div><dt>Personas hoy</dt><dd>{n(f.hoy.personas)}</dd></div>
							<div><dt>Partidas hoy</dt><dd>{n(f.hoy.partidas)}</dd></div>
							<div><dt>Partidas en total</dt><dd>{n(f.partidas)}</dd></div>
						</dl>
						<div class="barras" aria-hidden="true">
							{#each f.porDia.slice(-EN_BARRAS) as d (d.dia)}
								<div class="dia">
									<i style:height="{(d.personas / alto) * 100}%"></i>
									<span>{fecha(d.dia, true)}<br /><b>{n(d.personas)}</b> {d.personas === 1 ? 'persona' : 'personas'}, <b>{n(d.partidas)}</b> {d.partidas === 1 ? 'partida' : 'partidas'}</span>
								</div>
							{/each}
						</div>
						<p class="eje" aria-hidden="true"><span>{fecha(f.porDia.at(-EN_BARRAS)!.dia)}</span><span>Personas por día</span><span>hoy</span></p>
						<details>
							<summary>Día por día</summary>
							<table>
								<thead><tr><th>Día</th><th>Personas</th><th>Partidas</th></tr></thead>
								<tbody>
									{#each f.porDia.filter((d) => d.dia >= f.desde!).reverse() as d (d.dia)}
										<tr><td>{fecha(d.dia, true)}</td><td>{n(d.personas)}</td><td>{n(d.partidas)}</td></tr>
									{/each}
								</tbody>
							</table>
						</details>
					{:else}
						<p class="nota">Todavía no llega ninguna partida.</p>
					{/if}
				</li>
			{/each}
		</ul>

		<h2>Cómo leerlo</h2>
		<ul class="leer">
			<li>Una persona es un navegador que empezó una partida ese día. Quien juega en el teléfono y en la computadora sale dos veces, y quien juega dos juegos sale en los dos.</li>
			<li>Faltan los que escogieron «No contarme», los que piden que no los sigan (Brave lo pide solo) y los que tienen un bloqueador que frene el aviso. Hay más gente que la que sale aquí, no menos.</li>
			<li>En público sale «jugando ahora» desde {MINIMO} personas a la vez. Antes de eso, el total de partidas.</li>
			<li>Hoy van {n(r.avisos)} avisos de los {n(r.tope)} que se cuentan al día en el plan gratis.</li>
		</ul>
	{/if}
</main>

<style>
	.ahora {
		margin-bottom: 0.25rem;
		font-size: 1.15rem;
	}
	.ahora b {
		color: var(--texto);
		font-family: var(--fuente-titulo);
		font-size: clamp(2.6rem, 10vw, 3.6rem);
		line-height: 1;
	}
	.nota {
		font-size: 0.98rem;
	}
	.aviso {
		padding: 0.9rem 1.1rem;
		border-radius: 0.75rem;
		background: #3a2a12;
		color: #ffe2ad;
	}
	.juegos {
		list-style: none;
		margin: 2rem 0 0;
		padding: 0;
		display: grid;
		gap: 1rem;
	}
	.juegos > li {
		padding: 1.1rem 1.25rem;
		border-radius: 1rem;
		background: var(--superficie);
	}
	.cabeza {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 1rem;
	}
	.pagina .cabeza h2,
	.pagina .cabeza p,
	.pagina li > .nota {
		margin: 0;
	}
	.vivo b {
		color: #5fe39d;
	}
	.cabeza b {
		font-size: 1.35rem;
	}
	dl {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.75rem;
		margin: 0.75rem 0 1rem;
	}
	dt {
		color: var(--texto-tenue);
		font-size: 0.88rem;
		line-height: 1.3;
	}
	dd {
		margin: 0;
		font-size: 1.35rem;
		font-weight: 700;
	}
	dl div {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
	}
	.barras {
		display: flex;
		align-items: stretch;
		gap: 2px;
		height: 4.5rem;
		border-bottom: 1px solid #4a3d6b;
	}
	.dia {
		position: relative;
		flex: 1;
		display: flex;
		align-items: flex-end;
		justify-content: center;
	}
	i {
		width: 100%;
		max-width: 1.5rem;
		border-radius: 4px 4px 0 0;
		background: var(--violeta);
	}
	.dia:hover i {
		background: var(--violeta-claro);
	}
	.dia span {
		display: none;
		position: absolute;
		z-index: 1;
		bottom: calc(100% + 0.4rem);
		left: 50%;
		translate: -50%;
		width: max-content;
		padding: 0.4rem 0.7rem;
		border-radius: 0.5rem;
		background: #2a2140;
		font-size: 0.88rem;
		line-height: 1.4;
		pointer-events: none;
	}
	.dia:nth-child(-n + 4) span {
		left: 0;
		translate: 0;
	}
	.dia:nth-last-child(-n + 4) span {
		left: auto;
		right: 0;
		translate: 0;
	}
	.dia:hover span {
		display: block;
	}
	.pagina .eje {
		display: flex;
		justify-content: space-between;
		margin: 0.3rem 0 0;
		color: var(--texto-tenue);
		font-size: 0.85rem;
	}
	summary {
		display: list-item;
		min-height: 2.75rem;
		padding-block: 0.6rem;
		cursor: pointer;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 0.4rem 0;
		border-top: 1px solid var(--borde);
		text-align: right;
		font-weight: 400;
	}
	th {
		color: var(--texto-tenue);
		font-size: 0.9rem;
		border: 0;
	}
	th:first-child,
	td:first-child {
		text-align: left;
	}
	.leer {
		margin: 0;
		padding-left: 1.2rem;
		color: var(--texto-suave);
	}
	.leer li {
		margin-bottom: 0.6rem;
	}
</style>
