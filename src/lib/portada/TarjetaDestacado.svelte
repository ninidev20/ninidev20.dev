<script lang="ts">
	import type { Destacado } from '#lib/destinos.ts';

	let { d }: { d: Destacado } = $props();
</script>

<article class="tarjeta" class:herramienta={!d.imagen.credito}>
	<div class="arte">
		<!-- Debajo del pliegue: carga diferida para que lo usable llegue primero. -->
		<img
			src={d.imagen.src}
			alt={d.imagen.alt}
			width={d.imagen.ancho}
			height={d.imagen.alto}
			loading="lazy"
			decoding="async"
		/>
		{#if d.imagen.credito}
			<span class="credito">{d.imagen.credito}</span>
		{/if}
	</div>
	<div class="info">
		<span class="estado">{d.estado}</span>
		<div class="nombre">
			<img src={d.icono} alt="" width="28" height="28" loading="lazy" />
			<h3>{d.nombre}</h3>
		</div>
		{#if d.tipo}<p class="tipo">{d.tipo}</p>{/if}
		<p>{d.resumen}</p>
		<div class="acciones">
			<a class="accion oscura" href={d.accion.href} rel={d.accion.externo ? 'external' : undefined}
				>{d.accion.texto} <span aria-hidden="true">↗</span></a
			>
			<a href={d.codigo} rel="noopener"
				>Código<span class="solo-lectores"> de {d.nombre} en GitHub</span>
				<span aria-hidden="true">↗</span></a
			>
		</div>
	</div>
</article>

<style>
	.tarjeta {
		display: flex;
		flex-direction: column;
		height: 100%;
		min-width: 0;
		border: 1px solid var(--linea-papel);
		border-radius: 0.95rem;
		overflow: hidden;
		background: #fff;
	}

	.arte {
		position: relative;
		aspect-ratio: 2.05;
		overflow: hidden;
		background: #171126;
	}

	.arte img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.herramienta .arte img {
		object-fit: contain;
		background: #161225;
	}

	.credito {
		position: absolute;
		right: 0.5rem;
		bottom: 0.5rem;
		padding: 0.25rem 0.5rem;
		border-radius: 0.3rem;
		background: #1a1828e8;
		color: #fff;
		font-size: 0.7rem;
	}

	.info {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		padding: 1.25rem 1.3rem 1.35rem;
	}

	.estado {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		margin-bottom: 0.55rem;
		padding: 0.25rem 0.5rem;
		border-radius: 0.3rem;
		background: #eff6ef;
		color: #295443;
		font-size: 0.75rem;
		font-weight: 700;
	}

	.estado::before {
		content: '';
		width: 0.4rem;
		height: 0.4rem;
		border-radius: 50%;
		background: #3d8f70;
	}

	.nombre {
		display: flex;
		align-items: center;
		gap: 0.6rem;
	}

	.nombre img {
		border-radius: 0.25rem;
	}

	h3 {
		margin: 0;
		font-family: var(--fuente-titulo);
		font-size: 1.75rem;
		letter-spacing: -0.05em;
		line-height: 1.07;
	}

	p {
		margin: 0.55rem 0 0.9rem;
		color: var(--tinta-suave);
		font-size: 0.95rem;
		line-height: 1.55;
	}

	.tipo {
		margin: 0.2rem 0 0;
		color: #5c4680;
		font-size: 0.78rem;
		font-weight: 700;
	}

	.acciones {
		margin-top: auto;
	}
</style>
