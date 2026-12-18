<!--
	Al lado de cada demo: la línea de código que dice lo que está pasando y un control que la
	cambia de verdad (como en animejs.com). El código se actualiza solo mientras la demo avanza.
-->
<script lang="ts">
	let {
		codigo,
		boton,
		accion,
		nota = ''
	}: {
		codigo: string;
		/** Texto del botón: lo que hace al tocarlo. */
		boton: string;
		accion: () => void;
		/** Otra forma de usarla, en corto (por ejemplo «o arrástrala»). */
		nota?: string;
	} = $props();

	// Sin JavaScript el botón no haría nada: aparece cuando la página ya puede responder.
	let lista = $state(false);
	$effect(() => {
		lista = true;
	});
</script>

<div class="consola">
	<code><span class="prompt" aria-hidden="true">&gt;</span> {codigo}</code>
	<span class="control" class:lista>
		{#if nota}<small>{nota}</small>{/if}
		<button type="button" onclick={accion}>{boton}</button>
	</span>
</div>

<style>
	.control:not(.lista) {
		visibility: hidden;
	}

	.consola {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.6rem 1rem;
		margin-top: 0.9rem;
		padding: 0.55rem 0.55rem 0.55rem 0.95rem;
		border: 1px solid #ffffff1f;
		border-radius: 0.8rem;
		background: #ffffff08;
	}

	code {
		min-width: 0;
		overflow-wrap: anywhere;
		color: var(--texto-d, #f6f3fa);
		font: 600 0.86rem/1.4 var(--fuente-codigo);
	}

	.prompt {
		color: var(--acento);
	}

	.control {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		margin-left: auto;
	}

	small {
		color: var(--suave-d, #d6d2e2);
		font-size: 0.82rem;
	}

	button {
		min-height: 2.75rem;
		padding: 0.45rem 0.95rem;
		border: 0;
		border-radius: 0.55rem;
		background: var(--acento);
		color: #171122;
		font: 700 0.9rem/1 var(--fuente-texto, inherit);
		cursor: pointer;
		transition: filter 200ms var(--curva-nini, ease);
	}

	button:hover {
		filter: brightness(1.08);
	}

	button:active {
		transform: translateY(1px);
	}
</style>
