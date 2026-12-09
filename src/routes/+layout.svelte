<script lang="ts">
	import '@fontsource/space-grotesk/700.css';
	import '@fontsource/jetbrains-mono/500.css';
	import '../app.css';
	import { page } from '$app/state';
	import { redes, repo } from '#lib/sitio.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const secciones = [
		{ href: '/proyectos', texto: 'Proyectos' },
		{ href: '/bitacora', texto: 'Bitácora' },
		{ href: '/crea-con-nosotros', texto: 'Crea con nosotros' },
		{ href: '/acerca', texto: 'Acerca de' }
	];
</script>

<a class="saltar" href="#contenido">Saltar al contenido</a>

<header class="cabecera">
	<a class="marca" href="/" aria-label="NiniDev20, inicio">
		<img src="/brand/nini-480.webp" width="36" height="36" alt="" />
		<span>NiniDev20</span>
	</a>
	<nav aria-label="Principal">
		<ul>
			{#each secciones as s (s.href)}
				<li>
					<a href={s.href} aria-current={page.url.pathname === s.href
						? 'page'
						: page.url.pathname.startsWith(s.href + '/')
							? 'location'
							: undefined}>
						{s.texto}
					</a>
				</li>
			{/each}
		</ul>
	</nav>
</header>

<div id="contenido">
	{@render children()}
</div>

<footer class="pie">
	<h2 class="solo-lectores">Redes de NiniDev20</h2>
	<ul>
		{#each redes as red (red.nombre)}
			<li><a href={red.url} rel="me noopener">{red.nombre}</a></li>
		{/each}
	</ul>
	<p>Hecho en abierto. <a href={repo} rel="noopener">El código está en GitHub</a>.</p>
</footer>

<style>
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
		max-width: 72rem;
		margin: 0 auto;
		padding: 1rem clamp(1.25rem, 5vw, 3rem);
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem 1.5rem;
	}

	.marca {
		display: inline-flex;
		align-items: center;
		gap: 0.6rem;
		min-height: 2.75rem;
		color: var(--texto);
		text-decoration: none;
		font-family: var(--fuente-titulo);
		font-size: 1.15rem;
	}

	.marca img {
		border-radius: 50%;
	}

	nav ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0 1.25rem;
	}

	nav a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		color: var(--texto-suave);
		text-decoration: none;
		font-weight: 500;
	}

	nav a:hover,
	nav a[aria-current] {
		color: var(--texto);
	}

	nav a[aria-current] {
		text-decoration: underline;
		text-decoration-color: var(--violeta);
		text-decoration-thickness: 2px;
		text-underline-offset: 0.4em;
	}

	.pie {
		margin-top: 2rem;
		padding: 1.5rem clamp(1.25rem, 5vw, 3rem) 2rem;
		border-top: 1px solid var(--borde);
		text-align: center;
	}

	.pie ul {
		list-style: none;
		margin: 0 auto;
		padding: 0;
		max-width: 72rem;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0 1.25rem;
	}

	.pie ul a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		color: var(--texto-tenue);
		text-decoration: none;
	}

	.pie ul a:hover {
		color: var(--texto);
	}

	.pie p {
		margin: 0.75rem 0 0;
		color: var(--texto-tenue);
		font-size: 0.95rem;
	}
</style>
