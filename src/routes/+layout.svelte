<script lang="ts">
	import '@fontsource/space-grotesk/700.css';
	import '@fontsource/jetbrains-mono/500.css';
	import '../app.css';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { correo, redes, repo } from '#lib/sitio.ts';
	import { iconosRedes } from '#lib/iconosRedes.ts';
	import { barra, destinos, pie } from '#lib/destinos.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	/** Encima de un juego no van ni la cabecera ni el pie. */
	const suelta = $derived(page.route.id === '/amigos/panel');

	// Los avisos de los amigos, en cualquier página. Solo para quien tiene lista, y cuando ya cargó todo.
	onMount(() => {
		try {
			if (localStorage.getItem('nini.amigos') !== '1') return;
		} catch {
			return;
		}
		const traer = () => void import(/* @vite-ignore */ `${location.origin}/amigos.js`).catch(() => {});
		if (document.readyState === 'complete') setTimeout(traer, 500);
		else addEventListener('load', () => setTimeout(traer, 500), { once: true });
	});

	let menuAbierto = $state(false);
	let resumenMenu: HTMLElement | undefined = $state();

	/** La pestaña activa: Recreo en /recreo/ y ESSIA en /essia/. */
	function actual(href: string): 'page' | undefined {
		if (href.startsWith('/#')) return undefined;
		return page.url.pathname === href || page.url.pathname === href.replace(/\/$/, '')
			? 'page'
			: undefined;
	}

	function cerrarConEscape(e: KeyboardEvent) {
		if (e.key === 'Escape' && menuAbierto) {
			menuAbierto = false;
			resumenMenu?.focus();
		}
	}

	afterNavigate(() => {
		menuAbierto = false;
	});
</script>

<svelte:window onkeydown={cerrarConEscape} />

{#if !suelta}
<a class="saltar" href="#contenido">Saltar al contenido</a>

<header class="cabecera">
	<div class="barra">
		<a class="marca" href="/" aria-label="NiniDev20, inicio">
			<img src="/brand/nini-480.webp" width="40" height="40" alt="" />
			<span>NiniDev<span class="veinte">20</span></span>
		</a>

		<nav class="escritorio" aria-label="Principal">
			<ul>
				{#each barra as s (s.href)}
					<li>
						<a
							href={s.href}
							rel={s.externo ? 'external' : undefined}
							aria-current={actual(s.href)}>{s.texto}{#if s.nota}<small class="nota">{' '}{s.nota}</small>{/if}</a
						>
					</li>
				{/each}
			</ul>
		</nav>

		<a class="github" href={destinos.github.href} rel="noopener">
			GitHub <span aria-hidden="true">↗</span>
		</a>

		<!-- Sin JavaScript, <details> abre y cierra igual; el script solo añade Escape y cerrar al elegir. -->
		<details class="movil" bind:open={menuAbierto}>
			<summary bind:this={resumenMenu}>Menú</summary>
			<nav aria-label="Principal móvil">
				<ul>
					{#each barra as s (s.href)}
						<li>
							<a
								href={s.href}
								rel={s.externo ? 'external' : undefined}
								aria-current={actual(s.href)}
								onclick={() => (menuAbierto = false)}>{s.texto}{#if s.nota}<small class="nota">{' '}{s.nota}</small>{/if}</a
							>
						</li>
					{/each}
					<li>
						<a href={destinos.github.href} rel="noopener" onclick={() => (menuAbierto = false)}
							>GitHub <span aria-hidden="true">↗</span></a
						>
					</li>
				</ul>
			</nav>
		</details>
	</div>
</header>
{/if}

<div id="contenido">
	{@render children()}
</div>

{#if !suelta}
<footer class="pie">
	<div class="pie-dentro">
		<a class="marca" href="/"><span>NiniDev<span class="veinte">20</span></span></a>
		<nav aria-label="Páginas">
			<ul>
				{#each pie as p (p.href)}
					<li><a href={p.href} aria-current={actual(p.href)}>{p.texto}</a></li>
				{/each}
			</ul>
		</nav>
	</div>
	<h2 class="solo-lectores">Redes de NiniDev20</h2>
	<ul class="redes">
		{#each redes as red (red.nombre)}
			<li>
				<a href={red.url} rel="me noopener" aria-label={red.nombre} title={red.nombre}>
					<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"
						><path d={iconosRedes[red.nombre]} /></svg
					>
				</a>
			</li>
		{/each}
	</ul>
	<p>Hecho en abierto. <a href={repo} rel="noopener">El código está en GitHub</a>. Escríbenos a <a href="mailto:{correo}">{correo}</a>.</p>
</footer>
{/if}

<style>
	/* La aclaración sale solo donde cabe: en el menú del teléfono y en pantallas anchas. */
	@media (min-width: 47.01rem) and (max-width: 66rem) {
		.escritorio .nota {
			display: none;
		}
	}

	.nota {
		margin-left: 0.4em;
		font-size: 0.8em;
		font-weight: 500;
		opacity: 0.75;
	}

	.saltar {
		position: absolute;
		left: 1rem;
		top: -4rem;
		padding: 0.75rem 1rem;
		background: var(--violeta);
		color: var(--texto);
		border-radius: 0.5rem;
		z-index: 10;
	}

	.saltar:focus {
		top: 1rem;
	}

	.cabecera {
		background: var(--noche);
		border-bottom: 1px solid #302d49;
		position: relative;
		z-index: 3;
	}

	.barra {
		width: var(--ancho);
		margin-inline: auto;
		min-height: 4.5rem;
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		gap: 1.5rem;
	}

	.marca {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		width: max-content;
		min-height: 2.75rem;
		color: var(--texto);
		text-decoration: none;
		font-family: var(--fuente-titulo);
		font-size: 1.4rem;
		letter-spacing: -0.04em;
		line-height: 1;
	}

	.marca img {
		border-radius: 50%;
	}

	.veinte {
		color: #bd9aff;
	}

	.escritorio ul,
	.movil ul,
	.pie ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.escritorio ul {
		display: flex;
		gap: 2.25rem;
	}

	/* En tabletas los enlaces se juntan un poco, para que quepan todos. */
	@media (max-width: 66rem) {
		.escritorio ul {
			gap: clamp(0.75rem, 1.9vw, 1.5rem);
		}
	}

	.escritorio a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		color: var(--texto-suave);
		text-decoration: none;
		font-weight: 500;
		white-space: nowrap;
	}

	.escritorio a:hover,
	.escritorio a[aria-current='page'] {
		color: var(--texto);
	}

	.escritorio a[aria-current='page'] {
		text-decoration: underline;
		text-decoration-color: var(--violeta-claro);
		text-decoration-thickness: 2px;
		text-underline-offset: 0.5em;
	}

	.github {
		justify-self: end;
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		min-height: 2.75rem;
		padding: 0 0.9rem;
		border: 1px solid #4a425f;
		border-radius: 0.55rem;
		color: var(--texto);
		text-decoration: none;
		font-size: 0.95rem;
	}

	.github:hover {
		border-color: var(--violeta-claro);
		color: var(--texto);
	}

	.movil {
		display: none;
	}

	@media (max-width: 47rem) {
		.barra {
			grid-template-columns: 1fr auto;
			min-height: 3.8rem;
			gap: 0.75rem;
		}

		.escritorio,
		.github {
			display: none;
		}

		.movil {
			display: block;
		}

		.movil summary {
			list-style: none;
			cursor: pointer;
			display: inline-flex;
			align-items: center;
			min-height: 2.75rem;
			padding: 0 0.9rem;
			border: 1px solid #6a587e;
			border-radius: 0.5rem;
			font-weight: 700;
			font-size: 0.95rem;
			color: var(--texto);
		}

		.movil summary::-webkit-details-marker {
			display: none;
		}

		.movil nav {
			position: absolute;
			right: 1rem;
			top: calc(100% - 0.4rem);
			min-width: 12rem;
			padding: 0.5rem;
			background: #242038;
			border: 1px solid #726087;
			border-radius: 0.65rem;
			box-shadow: 0 9px 21px #0006;
		}

		.movil a {
			display: flex;
			align-items: center;
			gap: 0.35rem;
			min-height: 2.75rem;
			padding: 0 0.75rem;
			border-radius: 0.35rem;
			color: var(--texto);
			text-decoration: none;
		}

		.movil a:hover,
		.movil a[aria-current='page'] {
			background: #3d2b57;
		}

		.marca {
			font-size: 1.3rem;
		}

		.pie-dentro {
			flex-direction: column;
			justify-content: center;
		}

		.pie-dentro ul {
			justify-content: center;
		}
	}

	.pie {
		padding: 1.75rem 0 2rem;
		border-top: 1px solid var(--borde);
		background: var(--noche);
		text-align: center;
	}

	.pie-dentro {
		width: var(--ancho);
		margin: 0 auto 0.5rem;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem 1.5rem;
	}

	.pie-dentro ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0 1.25rem;
	}

	.pie a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		color: var(--texto-tenue);
		text-decoration: none;
	}

	.pie a:hover,
	.pie a[aria-current='page'] {
		color: var(--texto);
	}

	.pie .marca {
		color: var(--texto);
	}

	.redes {
		width: var(--ancho);
		margin: 0.25rem auto 0;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0;
	}

	/* Si las ocho no caben en una fila, dos filas parejas de cuatro. */
	@media (max-width: 24.2rem) {
		.redes {
			display: grid;
			grid-template-columns: repeat(4, 2.75rem);
		}
	}

	.redes a {
		justify-content: center;
		width: 2.75rem;
		border-radius: 50%;
		transition:
			color 0.15s,
			background-color 0.15s;
	}

	.redes a:hover,
	.redes a:focus-visible {
		background: #2a2140;
	}

	.redes svg {
		fill: currentColor;
	}

	.pie p {
		width: var(--ancho);
		margin: 0.75rem auto 0;
		color: var(--texto-tenue);
		font-size: 0.95rem;
	}

	.pie p a {
		display: inline;
		color: var(--lila);
	}
</style>
