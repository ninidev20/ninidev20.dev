<!-- La cara de alguien: su inicial sobre un color que sale de su usuario. Nadie sube fotos. -->
<script lang="ts">
	let { usuario, conectado = false, grande = false }: { usuario: string; conectado?: boolean; grande?: boolean } = $props();
	const tono = $derived([...usuario].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 360, 7));
</script>

<span class={['cara', { conectado, grande }]} style:--tono={tono} aria-hidden="true">{usuario.replace(/[^a-z]/g, '')[0]}</span>

<style>
	.cara {
		position: relative;
		flex: none;
		display: grid;
		place-items: center;
		width: 2.6rem;
		height: 2.6rem;
		border-radius: 50%;
		background: linear-gradient(150deg, hsl(var(--tono) 75% 78%), hsl(calc(var(--tono) + 40) 65% 62%));
		color: #1b1230;
		font: 700 1.25rem/1 var(--fuente-titulo);
		text-transform: uppercase;
	}
	.grande {
		width: 4rem;
		height: 4rem;
		font-size: 2rem;
	}
	.conectado::after {
		content: '';
		position: absolute;
		right: -0.05rem;
		bottom: -0.05rem;
		width: 0.85rem;
		height: 0.85rem;
		border: 0.16rem solid var(--fondo-cara, var(--fondo));
		border-radius: 50%;
		background: #5fe3a1;
	}
</style>
