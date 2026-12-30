<!-- Reportar a alguien. Vale para cualquiera, esté o no en la lista. -->
<script lang="ts">
	import { casa, reportar } from './casa.svelte.ts';
	import { FORMA, limpio, MOTIVOS, type Motivo } from './comun.ts';

	let { usuario = '', cierra }: { usuario?: string; cierra: () => void } = $props();
	let quien = $state('');
	let motivo = $state<Motivo | ''>('');
	let nota = $state('');
	let bloquear = $state(true);
	const a = $derived(usuario || limpio(quien));

	async function mandar(e: SubmitEvent) {
		e.preventDefault();
		if (motivo && (await reportar(a, motivo, nota, bloquear))) cierra();
	}
</script>

<form class="reporte" onsubmit={mandar}>
	<h2>{usuario ? `Reportar a @${usuario}` : 'Reportar a alguien'}</h2>
	<p>Nos llega a nosotros. A esa persona no se le avisa.</p>
	{#if !usuario}
		<label for="reportado">Su usuario</label>
		<input id="reportado" bind:value={quien} placeholder="usuario" maxlength="17" autocomplete="off" autocapitalize="none" spellcheck="false" required />
	{/if}
	<fieldset>
		<legend>¿Qué pasó?</legend>
		{#each Object.entries(MOTIVOS) as [id, texto] (id)}
			<label class="opcion"><input type="radio" name="motivo" value={id} bind:group={motivo} required />{texto}</label>
		{/each}
	</fieldset>
	<label for="nota">Cuéntanos más, si quieres</label>
	<textarea id="nota" bind:value={nota} rows="2" maxlength="500"></textarea>
	<label class="opcion"><input type="checkbox" bind:checked={bloquear} />Bloquear también</label>
	<p class="peligro">Si alguien está en peligro ahora mismo, llama a emergencias y habla con un adulto de confianza.</p>
	<p class="falla" role="alert">{casa.falla}</p>
	<div class="fila">
		<button class="boton principal" disabled={casa.ocupado || !motivo || !FORMA.test(a)}>Mandar reporte</button>
		<button class="boton" type="button" onclick={cierra}>Cancelar</button>
	</div>
</form>

<style>
	.reporte {
		display: grid;
		gap: 0.6rem;
	}
	h2 {
		margin: 0;
		font: 700 1.4rem/1.2 var(--fuente-titulo);
		overflow-wrap: anywhere;
	}
	p {
		margin: 0;
		color: var(--texto-suave);
	}
	fieldset {
		margin: 0.4rem 0;
		padding: 0;
		border: 0;
	}
	legend,
	label:not(.opcion) {
		padding: 0;
		font-weight: 600;
	}
	.opcion {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		min-height: 2.75rem;
	}
	.opcion input {
		flex: none;
		width: 1.2rem;
		height: 1.2rem;
		accent-color: var(--violeta);
	}
	.peligro {
		font-size: 0.95rem;
	}
	.fila {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	button {
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
	button:disabled {
		opacity: 0.6;
		cursor: default;
	}
	.falla:empty {
		display: none;
	}
</style>
