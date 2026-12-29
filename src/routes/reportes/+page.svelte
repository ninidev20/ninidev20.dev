<!-- Los reportes por atender. Solo los ve quien lleva NiniDev20: el servidor revisa su cuenta. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import type { Reporte } from '#lib/amigos/amigos.ts';
	import { MOTIVOS, type Motivo } from '#lib/amigos/comun.ts';

	let l = $state<Reporte[] | null>(null);
	let falla = $state('');
	let ocupado = $state(false);

	async function pedir(ruta: string, cuerpo?: unknown) {
		ocupado = true;
		falla = '';
		const r = await fetch(`/amigos/api/${ruta}`, cuerpo ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) } : {}).catch(() => null);
		const j = (await r?.json().catch(() => null)) as Reporte[] | { error?: string } | null;
		if (r?.ok && Array.isArray(j)) l = j;
		else falla = (j && 'error' in j && j.error) || 'No hay conexión. Prueba en un momento.';
		ocupado = false;
	}
	onMount(() => void pedir('reportes'));
	const fecha = (t: number) => new Date(t).toLocaleString('es-PA', { dateStyle: 'medium', timeStyle: 'short' });
</script>

<svelte:head>
	<title>Reportes · NiniDev20</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="pagina" aria-busy={ocupado}>
	<h1>Reportes</h1>
	{#if falla}<p role="alert">{falla}</p>{/if}
	{#if l}
		{#if !l.length}<p>No hay ninguno por atender.</p>{/if}
		{#each l as r (r.id)}
			<article>
				<h2>@{r.usuario}</h2>
				<p><b>{MOTIVOS[r.motivo as Motivo] ?? r.motivo}</b>. Lo reportó @{r.de} el {fecha(r.cuando)}.</p>
				{#if r.nota}<blockquote>{r.nota}</blockquote>{/if}
				{#if r.mensajes.length}
					<details><summary>Lo último que se escribieron ({r.mensajes.length})</summary>
						<ul>{#each r.mensajes as m (m.cuando)}<li><b>@{m.mio ? r.de : r.usuario}</b> <small>{fecha(m.cuando)}</small><br />{m.texto}</li>{/each}</ul>
					</details>
				{/if}
				<div class="fila">
					<button class="boton" disabled={ocupado} onclick={() => pedir('atender', { id: r.id })}>Listo, sin hacer nada más</button>
					{#if r.vetado}<span>Ya no puede usar la lista de amigos.</span>
					{:else}<button class="boton peligro" disabled={ocupado} onclick={() => pedir('atender', { id: r.id, vetar: true })}>Quitarle la lista de amigos</button>{/if}
				</div>
			</article>
		{/each}
	{:else if !falla}<p>Buscando…</p>{:else}<a class="boton" href="/cuenta">Ir a tu cuenta</a>{/if}
</main>

<style>
	article {
		margin: 0 0 1.25rem;
		padding: 1.25rem;
		border-radius: 1rem;
		background: var(--superficie);
	}
	h2 {
		margin-top: 0;
	}
	blockquote,
	ul {
		margin: 0 0 1rem;
		padding: 0 0 0 1rem;
		border-left: 3px solid var(--violeta);
		list-style: none;
		overflow-wrap: anywhere;
		white-space: pre-line;
	}
	summary {
		min-height: 2.75rem;
		cursor: pointer;
	}
	li {
		margin-bottom: 0.7rem;
	}
	small {
		color: var(--texto-tenue);
	}
	.fila {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem;
	}
	button {
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
	.peligro {
		background: #a02c48;
	}
</style>
