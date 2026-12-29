<script lang="ts">
	import { ESTADOS_JUEGO, type EstadoJuego } from '#lib/juegos.ts';
	let { estado }: { estado: EstadoJuego } = $props();
</script>

<span class="estado {estado}">{ESTADOS_JUEGO[estado]}</span>

<style>
	.estado {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.2rem 0.65rem;
		border-radius: 999px;
		background: #0d0916cc;
		color: #fff;
		font-size: 0.82rem;
		font-weight: 700;
		line-height: 1.4;
		white-space: nowrap;
	}
	.estado::before {
		content: '';
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
		background: #b9b2c9;
	}
	.juega::before {
		background: #5fe39d;
	}
	.pruebas::before {
		background: #ffcf5c;
	}
	.pronto::before {
		background: #c49bff;
	}
</style>
