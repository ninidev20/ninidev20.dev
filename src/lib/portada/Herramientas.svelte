<!-- Las herramientas en un solo lugar: una pestaña por herramienta, cada una con su demo viva. -->
<script lang="ts">
	import { destinos } from '#lib/destinos.ts';
	import Lamina from './Lamina.svelte';
	import Consola from '#lib/vitrinas/Consola.svelte';
	import EidosVivo from '#lib/vitrinas/eidos/EidosVivo.svelte';
	import KinetraVivo from '#lib/vitrinas/kinetra/KinetraVivo.svelte';
	import { control, TEMAS_BRUMA } from '#lib/vitrinas/control.svelte.ts';

	const lista = [
		{ id: 'eidos', nombre: 'Eidos', que: 'Arma tu página bloque a bloque, directo en el lienzo, y llévate el código.', ...destinos.eidos },
		{ id: 'kinetra', nombre: 'Kinetra', que: 'Articula un personaje 2D y míralo moverse sin dibujar cada fotograma.', ...destinos.kinetra }
	] as const;
	let elegida: (typeof lista)[number]['id'] = $state('eidos');
	const actual = $derived(lista.find((h) => h.id === elegida)!);

	function cambiarColor() {
		control.eidos.tema = (control.eidos.tema + 1) % TEMAS_BRUMA.length;
		control.eidos.accion = `pagina.tema('${TEMAS_BRUMA[control.eidos.tema].nombre}')`;
	}
	function alternarZorro() {
		control.kinetra.forzado = control.kinetra.estado === 'correr' ? 'caminar' : 'correr';
		control.kinetra.estado = control.kinetra.forzado;
	}
	/** Flechas entre pestañas, como espera quien navega con teclado. */
	function flechas(e: KeyboardEvent) {
		if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
		const n = lista.length;
		const i = (lista.findIndex((h) => h.id === elegida) + (e.key === 'ArrowRight' ? 1 : n - 1)) % n;
		elegida = lista[i].id;
		(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role=tab]')[i].focus();
	}
</script>

<section class="capitulo herramientas" id="crear" aria-labelledby="crear-titulo">
	<Lamina
		imagen="taller"
		foco="60% 55%"
		alt="El creador de NiniDev20 dibuja un zorro en su tableta mientras Nini lo acompaña; por la ventana se ven las islas flotantes"
	>
		<div class="cabeza">
			<h2 id="crear-titulo">Y si quieres <em>hacer lo tuyo.</em></h2>
			<p>ESSIA reúne herramientas creativas abiertas, sin cuenta y en tu navegador.</p>
			<a class="todas" href={destinos.herramientas.href} rel="external">Conocer ESSIA <span aria-hidden="true">→</span></a>
		</div>
	</Lamina>
	<div class="dentro">
		<!-- svelte-ignore a11y_interactive_supports_focus -->
		<div class="pestanas" role="tablist" aria-label="Herramientas" onkeydown={flechas}>
			{#each lista as h (h.id)}
				<button type="button" role="tab" id="pestana-{h.id}" aria-selected={elegida === h.id} aria-controls="panel-herramienta" tabindex={elegida === h.id ? 0 : -1} onclick={() => (elegida = h.id)}>{h.nombre}</button>
			{/each}
		</div>
		<div class="panel" role="tabpanel" id="panel-herramienta" aria-labelledby="pestana-{elegida}">
			<p class="que">
				{actual.que}
				<a href={actual.href} rel="external">Abrir {actual.nombre} <span aria-hidden="true">→</span></a>
			</p>
			{#if elegida === 'eidos'}
				<EidosVivo />
				<Consola codigo={control.eidos.accion} boton="Cambiar color" nota="o toca un bloque" accion={cambiarColor} />
			{:else}
				<KinetraVivo />
				<Consola codigo="zorro.animar('{control.kinetra.estado}', '{control.kinetra.direccion}')" boton={control.kinetra.estado === 'correr' ? 'Que camine' : 'Que corra'} accion={alternarZorro} />
			{/if}
		</div>
		<noscript><p class="que"><a href={destinos.kinetra.href} rel="external">Abrir Kinetra</a></p></noscript>
	</div>
</section>

<style>
	.dentro {
		width: var(--ancho);
		margin-inline: auto;
	}
	/* La lámina ya trae su propio aire arriba. */
	section.herramientas.capitulo {
		padding-top: 0;
	}
	.cabeza {
		max-width: 33rem;
	}
	.cabeza p,
	.que {
		margin: 0;
		color: var(--suave-d);
		font-size: 1.08rem;
	}
	.cabeza p {
		color: #ece6f7;
	}
	.cabeza .todas,
	.cabeza .todas:hover {
		min-height: 3.1rem;
		margin-top: 1.25rem;
		padding: 0.6rem 1.35rem;
		border-radius: 0.7rem;
		background: #db94ff;
		color: #14061c;
		text-decoration: none;
		text-shadow: none;
	}
	.cabeza .todas:hover {
		filter: brightness(1.08);
	}
	a {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		min-height: 2.75rem;
		color: var(--acento);
		font-weight: 700;
		text-decoration: none;
	}
	a:hover {
		color: #fff;
		text-decoration: underline;
		text-underline-offset: 0.25em;
	}
	.pestanas {
		display: flex;
		gap: 0.5rem;
		margin: 1.75rem 0 1rem;
	}
	.pestanas button {
		min-height: 2.9rem;
		padding: 0.5rem 1.3rem;
		border: 1px solid #ffffff2d;
		border-radius: 0.6rem;
		background: transparent;
		color: var(--texto-d);
		font: 700 1rem/1 var(--fuente-texto);
		cursor: pointer;
	}
	.pestanas button:hover {
		border-color: var(--acento);
	}
	.pestanas [aria-selected='true'] {
		border-color: transparent;
		background: var(--acento);
		color: #171122;
	}
	.que {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0 1.5rem;
		margin-bottom: 1rem;
	}
	.panel {
		max-width: 62rem;
		margin-inline: auto;
	}
</style>
