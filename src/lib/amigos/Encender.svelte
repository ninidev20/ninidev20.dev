<!--
	Encender el chat escrito. Pregunta mes y año sin decir para qué edad es, para no sugerir la respuesta, y la
	cuenta se saca aquí: al servidor solo le llega que lo encendió.
-->
<script lang="ts">
	import { casa, hacer } from './casa.svelte.ts';
	import { cumple } from './texto.ts';

	let { cierra }: { cierra: () => void } = $props();
	const NO = 'nini.chat';
	const recordado = () => {
		try {
			return localStorage.getItem(NO) === 'no';
		} catch {
			return false;
		}
	};
	const ano = new Date().getFullYear();
	const meses = Array.from({ length: 12 }, (_, i) => new Date(2026, i, 1).toLocaleDateString('es-PA', { month: 'long' }));
	let mes = $state('');
	let de = $state('');
	let no = $state(recordado());

	async function seguir(e: SubmitEvent) {
		e.preventDefault();
		if (!cumple(+mes, +de)) {
			no = true;
			try {
				localStorage.setItem(NO, 'no');
			} catch {
				// Sin memoria, vale lo que dure la página.
			}
			return;
		}
		if (await hacer('chat', { si: true })) cierra();
	}
</script>

{#if no}
	<div class="caja">
		<p>El chat escrito todavía no es para ti. Puedes seguir invitando a tus amigos y jugando con ellos igual que siempre.</p>
		<button class="boton" onclick={cierra}>Entendido</button>
	</div>
{:else}
	<form class="caja" onsubmit={seguir}>
		<p><b>¿Cuándo naciste?</b> Tu fecha no sale de este navegador: no la guardamos.</p>
		<div class="fila">
			<select aria-label="Mes" bind:value={mes} required><option value="" disabled>Mes</option>{#each meses as m, i (m)}<option value={String(i + 1)}>{m}</option>{/each}</select>
			<select aria-label="Año" bind:value={de} required><option value="" disabled>Año</option>{#each Array.from({ length: 101 }, (_, i) => ano - i) as a (a)}<option value={String(a)}>{a}</option>{/each}</select>
		</div>
		<p>Solo se escriben tus amigos y tú. No le digas a nadie tu dirección, tu escuela, tu teléfono ni tus contraseñas. Si alguien te incomoda, bloquea y repórtalo desde los tres puntos.</p>
		<div class="fila"><button class="boton principal" disabled={casa.ocupado || !mes || !de}>Encender</button><button class="boton" type="button" onclick={cierra}>Ahora no</button></div>
	</form>
{/if}

<style>
	.caja {
		display: grid;
		gap: 0.7rem;
		padding: 1rem;
		border-radius: 0.8rem;
		background: #251c40;
	}
	p {
		margin: 0;
		color: var(--texto-suave);
	}
	b {
		color: var(--texto);
	}
	.fila {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	select {
		flex: 1;
		min-width: 7rem;
		min-height: 3rem;
		padding: 0 0.8rem;
		border: 1px solid #6d5c93;
		border-radius: 0.6rem;
		background: var(--fondo);
		color: var(--texto);
		font: inherit;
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
</style>
