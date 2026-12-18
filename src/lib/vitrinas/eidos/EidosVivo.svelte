<!--
	02 · Eidos: una reproducción fiel del editor real de ESSIA Eidos (barra superior, lienzo con el
	ejemplo «Bruma» y barra de creación) que arma la página sola, bloque a bloque, como si alguien la
	estuviera haciendo. No es el editor: es HTML y CSS con los mismos colores, iconos y textos.

	El HTML del prerender ya trae la página terminada (es su póster). Con JS, el editor queda fijo
	en el centro de la pantalla y la página se arma a medida que bajas (ver pista.ts): bloques,
	vista de celular y exportar. Al subir se desarma. Con movimiento reducido o sin JS se queda
	terminada.
-->
<script lang="ts">
	import { avancePista } from '../pista.ts';
	import { control as ajustes, TEMAS_BRUMA } from '../control.svelte.ts';
	/** Iconos de Eidos (Icon.svelte del repo essia-eidos, 24×24, línea de 1.7). */
	const ICONOS = {
		undo: 'M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11',
		redo: 'm15 14 5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13',
		desktop: 'M3 5h18v11H3zM8 20h8M12 16v4',
		phone: 'M7 3h10v18H7zM11 18h2',
		eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
		download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
		more: 'M5 12h.01M12 12h.01M19 12h.01',
		section: 'M4 5h16v14H4zM4 10h16',
		text: 'M5 6h14M12 6v13M9 19h6',
		image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9.5h.01',
		button: 'M3 8h18v8H3zM8 12h8',
		columns: 'M4 5h7v14H4zM13 5h7v14h-7z',
		plus: 'M12 5v14M5 12h14'
	} as const;
	type Icono = keyof typeof ICONOS;

	const HERRAMIENTAS: { id: string; icono: Icono; nombre: string }[] = [
		{ id: 'seccion', icono: 'section', nombre: 'Sección' },
		{ id: 'texto', icono: 'text', nombre: 'Texto' },
		{ id: 'imagen', icono: 'image', nombre: 'Imagen' },
		{ id: 'boton', icono: 'button', nombre: 'Botón' },
		{ id: 'columnas', icono: 'columns', nombre: 'Columnas' }
	];

	const TITULO = 'Café entre nubes.';
	const DATOS = [
		['1.600 m', 'Cultivado en las laderas del volcán Barú, entre neblina y sol suave.'],
		['A mano', 'Cada cereza se recoge madura, una por una, en temporada.'],
		['Tostado aquí', 'Tostamos en Boquete cada semana para que llegue fresco.']
	];

	/** Cada paso: qué herramienta se toca y qué bloque aparece (con su rótulo de selección). */
	const GUION: { herramienta: string; rotulo: string }[] = [
		{ herramienta: 'seccion', rotulo: 'Sección' },
		{ herramienta: 'columnas', rotulo: 'Dos columnas' },
		{ herramienta: 'texto', rotulo: 'Texto' },
		{ herramienta: 'texto', rotulo: 'Título' },
		{ herramienta: 'texto', rotulo: 'Texto' },
		{ herramienta: 'imagen', rotulo: 'Imagen' },
		{ herramienta: 'boton', rotulo: 'Botón' },
		{ herramienta: 'columnas', rotulo: 'Tres columnas' }
	];
	const FINAL = GUION.length;

	// Estado del prerender: la página terminada, sin cursor ni selección.
	let paso = $state(FINAL);
	let letras = $state(TITULO.length);
	let seleccion = $state(0);
	let celular = $state(false);
	let tocando = $state('');
	let cursor = $state({ x: 0, y: 0, visible: false, clic: false });
	let desvanecer = $state(false);
	let exportado = $state(false);

	const rotulo = $derived(seleccion ? GUION[seleccion - 1].rotulo : '');

	/** Etapas: 0 hoja vacía, 1 a 8 los bloques del guion, 9 vista de celular, 10 exportada. */
	const ETAPAS = FINAL + 2;
	/**
	 * La demo nunca arranca con la hoja en blanco (parecería que no cargó): empieza con el menú,
	 * la portada en dos columnas y el rótulo, y construye encima desde el título.
	 */
	const INICIO = 3;

	/** Lo que diría el código del paso `n`, para la línea de al lado. */
	function accionDe(n: number): string {
		if (n >= ETAPAS) return "pagina.exportar('bruma.html')";
		if (n === FINAL + 1) return "vista.cambiar('celular')";
		return `pagina.agregar('${GUION[Math.max(1, n) - 1].rotulo}')`;
	}

	/** Tocar un bloque de la página lo selecciona y le cambia el color a toda la página. */
	function tocarBloque(e: MouseEvent) {
		const bloque = (e.target as HTMLElement).closest<HTMLElement>('[data-bloque]');
		if (!bloque) return;
		seleccion = +bloque.dataset.bloque!;
		ajustes.eidos.tema = (ajustes.eidos.tema + 1) % TEMAS_BRUMA.length;
		ajustes.eidos.accion = `bloque.color('${TEMAS_BRUMA[ajustes.eidos.tema].nombre}')`;
	}

	function vivir(figura: HTMLElement) {
		if (typeof IntersectionObserver === 'undefined') return;
		const reducido = matchMedia('(prefers-reduced-motion: reduce)');
		const marco = figura.querySelector<HTMLElement>('.marco')!;
		let control: AbortController | undefined;
		let etapa = ETAPAS;
		let meta = ETAPAS;
		let avisar: (() => void) | undefined;
		let mirando = 0;
		let apurado = false;

		const esperar = (ms: number, senal: AbortSignal) =>
			new Promise<void>((listo, falla) => {
				const t = setTimeout(listo, ms);
				senal.addEventListener('abort', () => (clearTimeout(t), falla(senal.reason)), { once: true });
			});

		/** Lleva el cursor al centro de un elemento del marco. */
		function apuntar(selector: string) {
			const blanco = marco.querySelector<HTMLElement>(selector);
			if (!blanco) return;
			const m = marco.getBoundingClientRect();
			const r = blanco.getBoundingClientRect();
			cursor = { x: r.left - m.left + r.width * 0.5, y: r.top - m.top + r.height * 0.55, visible: true, clic: false };
		}

		async function clic(selector: string, senal: AbortSignal) {
			apuntar(selector);
			await esperar(380, senal);
			cursor.clic = true;
			tocando = selector;
			await esperar(110, senal);
			cursor.clic = false;
			tocando = '';
		}

		/** El ancho del marco decide si el editor se ve como en computadora o en celular. */
		const angosto = () => marco.clientWidth < 34 * 16;

		/** Deja el editor tal como se ve en la etapa `n`, sin animar (al subir o al saltar lejos). */
		function poner(n: number) {
			n = Math.max(INICIO, n);
			ajustes.eidos.accion = accionDe(n);
			paso = Math.min(n, FINAL);
			letras = n >= 4 ? TITULO.length : 0;
			seleccion = n >= 1 && n <= FINAL ? n : 0;
			celular = n === FINAL + 1 && !angosto();
			exportado = n >= ETAPAS;
			desvanecer = false;
			etapa = n;
		}

		/** Juega el paso de la etapa actual a la siguiente, con el cursor. */
		async function avanzar(senal: AbortSignal) {
			const n = etapa + 1;
			ajustes.eidos.accion = accionDe(n);
			if (n <= FINAL) {
				await clic(`[data-herramienta="${GUION[n - 1].herramienta}"]`, senal);
				paso = n;
				seleccion = n;
				if (n === 4) {
					for (let l = 1; l <= TITULO.length; l++) {
						letras = l;
						await esperar(16, senal);
					}
				}
			} else if (n === FINAL + 1) {
				seleccion = 0;
				if (!angosto()) {
					await clic('[data-vista="celular"]', senal);
					celular = true;
				}
			} else {
				celular = false;
				await clic('[data-exportar]', senal);
				exportado = true;
			}
			etapa = n;
		}

		/** Persigue la etapa que marca el scroll: paso a paso si va cerca, de golpe si va lejos. */
		async function seguir(senal: AbortSignal) {
			poner(meta);
			for (;;) {
				if (etapa === meta) {
					// Mientras espera, el cursor ya apunta a la herramienta que sigue.
					const n = etapa + 1;
					if (n <= FINAL) apuntar(`[data-herramienta="${GUION[n - 1].herramienta}"]`);
					else if (n === FINAL + 1 && !angosto()) apuntar('[data-vista="celular"]');
					else if (n === ETAPAS) apuntar('[data-exportar]');
					else cursor = { ...cursor, visible: false };
					await new Promise<void>((listo) => (avisar = listo));
					avisar = undefined;
					if (senal.aborted) return;
				} else if (meta < etapa || apurado) {
					// Al subir, o si la vitrina ya se va a soltar, se pone de golpe: el final
					// siempre se alcanza a ver con el editor entero en pantalla.
					poner(meta);
				} else if (meta - etapa > 1) {
					// Si bajas rápido, salta hasta el paso anterior y anima solo el último:
					// lo que se ve siempre va al día con lo que bajaste.
					poner(meta - 1);
				} else {
					await avanzar(senal);
				}
			}
		}

		/** Etapa según lo recorrido: arranca al asomar y termina antes de que la vitrina se suelte. */
		function medir() {
			const avance = avancePista(figura);
			const t = avance.total;
			const k = Math.min(1, Math.max(0, (t - 0.28) / (0.78 - 0.28)));
			const n = INICIO + Math.floor(k * (ETAPAS - INICIO) + 1e-6);
			const antes = apurado;
			apurado = avance.fija > 0.62 && etapa < n;
			if (n !== meta || (apurado && !antes)) {
				meta = n;
				avisar?.();
			}
			mirando = requestAnimationFrame(medir);
		}

		function terminar() {
			control?.abort();
			control = undefined;
			avisar?.();
			cancelAnimationFrame(mirando);
			paso = FINAL;
			letras = TITULO.length;
			seleccion = 0;
			celular = false;
			exportado = false;
			desvanecer = false;
			etapa = ETAPAS;
			cursor = { ...cursor, visible: false };
		}

		let cerca = false;
		const aplicar = () => {
			const debe = cerca && !document.hidden && !reducido.matches;
			if (debe && !control) {
				control = new AbortController();
				cancelAnimationFrame(mirando);
				mirando = requestAnimationFrame(medir);
				const t = avancePista(figura).total;
				meta = INICIO + Math.floor(Math.min(1, Math.max(0, (t - 0.28) / 0.5)) * (ETAPAS - INICIO) + 1e-6);
				seguir(control.signal).catch(() => {});
			} else if (!debe && control) {
				terminar();
			}
		};

		// Empieza a seguir el scroll antes de asomar, para llegar ya en marcha.
		const vigia = new IntersectionObserver(
			(entradas) => {
				cerca = entradas.some((e) => e.isIntersecting);
				aplicar();
			},
			{ rootMargin: '40% 0px 40% 0px' }
		);
		vigia.observe(figura);
		document.addEventListener('visibilitychange', aplicar);
		reducido.addEventListener('change', aplicar);
		return () => {
			terminar();
			vigia.disconnect();
			document.removeEventListener('visibilitychange', aplicar);
			reducido.removeEventListener('change', aplicar);
		};
	}
</script>

{#snippet icono(nombre: Icono)}
	<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={ICONOS[nombre]} /></svg>
{/snippet}

<figure
	class="eidos"
	aria-label="El editor de ESSIA Eidos armando la página de ejemplo «Bruma», un café de Boquete, bloque a bloque"
	{@attach vivir}
>
	<div class="marco" class:desvanecer aria-hidden="true">
		<header class="barra">
			<span class="marca">
				<svg viewBox="0 0 172 44" focusable="false">
					<defs>
						<linearGradient id="eidos-cinta" x1="0%" y1="0%" x2="100%" y2="100%">
							<stop offset="0%" stop-color="#f9d58b" />
							<stop offset="52%" stop-color="#c39eff" />
							<stop offset="100%" stop-color="#8758f5" />
						</linearGradient>
					</defs>
					<g transform="translate(2, 3)" fill="none" stroke="url(#eidos-cinta)">
						<path d="M22 6 C17 13, 14 18, 22 25 C30 18, 27 13, 22 6 Z" stroke-width="2" />
						<path
							d="M22 23 C14 15, 4 15, 4 23 C4 31, 14 31, 22 23 C30 15, 40 15, 40 23 C40 31, 30 31, 22 23 Z"
							stroke-width="2.3"
							stroke-linecap="round"
						/>
						<circle cx="22" cy="23" r="2.6" fill="#fff4da" stroke="none" />
					</g>
					<g
						fill="none"
						stroke="#faf5ec"
						stroke-width="2.7"
						stroke-linecap="round"
						stroke-linejoin="round"
						transform="translate(54, 10)"
					>
						<path d="M18 3 H9 C4 3, 2 7, 2 12 C2 17, 4 21, 9 21 H18 M3 12 H15" />
						<path d="M44 5 H33 C29 5, 27 7, 27 9.5 C27 12, 29 12.5, 36 12.5 C43 12.5, 45 14, 45 17 C45 20, 42 21, 37 21 H27" />
						<path d="M71 5 H60 C56 5, 54 7, 54 9.5 C54 12, 56 12.5, 63 12.5 C70 12.5, 72 14, 72 17 C72 20, 69 21, 64 21 H54" />
						<path d="M84 3 V21" />
						<path d="M95 21 L106 3 L117 21" />
					</g>
				</svg>
				<i>Eidos</i>
			</span>
			<span class="historia">{@render icono('undo')}{@render icono('redo')}</span>
			<span class="vistas">
				<span class="vista" class:activa={!celular} data-vista="computadora">{@render icono('desktop')}<b>Computadora</b></span>
				<span class="vista" class:activa={celular} data-vista="celular">{@render icono('phone')}<b>Celular</b></span>
			</span>
			<span class="fin">
				<span class="previa">{@render icono('eye')}<b>Vista previa</b></span>
				<span class="exportar" data-exportar>{@render icono('download')}<b>Exportar</b></span>
				<span class="mas">{@render icono('more')}</span>
			</span>
		</header>

		<div class="mesa">
			<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (el botón de al lado hace lo mismo con teclado) -->
			<div class="hoja" class:celular onclick={tocarBloque} style:--verde={TEMAS_BRUMA[ajustes.eidos.tema].color}>
				<section class="b-nav" data-bloque="1" class:ve={paso >= 1} class:sel={seleccion === 1}>
					<strong>Bruma</strong>
					<span class="menu"><span>Origen</span><span>Cafés</span><span>Visítanos</span></span>
				</section>
				<section class="b-heroe" data-bloque="2" class:ve={paso >= 2} class:sel={seleccion === 2}>
					<div class="col">
						<p class="pequeno" data-bloque="3" class:ve={paso >= 3} class:sel={seleccion === 3}>BOQUETE, PANAMÁ</p>
						<p class="titulo" data-bloque="4" class:ve={paso >= 4} class:sel={seleccion === 4}>
							{TITULO.slice(0, letras)}<span class="caret" class:escribe={paso === 4 && letras < TITULO.length}></span>
						</p>
						<p class="bajada" data-bloque="5" class:ve={paso >= 5} class:sel={seleccion === 5}>Del corazón de Chiriquí a tu taza.</p>
						<span class="cta" data-bloque="7" class:ve={paso >= 7} class:sel={seleccion === 7}>Explorar cafés ↗</span>
					</div>
					<div class="col">
						<img
							data-bloque="6"
							class:ve={paso >= 6}
							class:sel={seleccion === 6}
							src="/vitrinas/eidos/bruma.webp"
							alt=""
							width="1200"
							height="840"
							loading="lazy"
							decoding="async"
						/>
					</div>
				</section>
				<section class="b-datos" data-bloque="8" class:ve={paso >= 8} class:sel={seleccion === 8}>
					{#each DATOS as [t, d] (t)}
						<div><strong>{t}</strong><span>{d}</span></div>
					{/each}
				</section>
				{#if rotulo}<span class="etiqueta" style:--n={seleccion}>{rotulo}</span>{/if}
			</div>
		</div>

		<nav class="creacion">
			{#each HERRAMIENTAS as h (h.id)}
				<span class="herramienta" class:toca={tocando.includes(`"${h.id}"`)} data-herramienta={h.id}
					>{@render icono(h.icono)}<b>{h.nombre}</b></span
				>
			{/each}
			<span class="raya"></span>
			<span class="herramienta">{@render icono('plus')}<b>Más</b></span>
		</nav>

		<svg
			class="cursor"
			class:visible={cursor.visible}
			class:clic={cursor.clic}
			style:translate="{cursor.x}px {cursor.y}px"
			viewBox="0 0 24 24"
			focusable="false"
		>
			<path d="M4 2.5 19.5 12l-7 1.6-3.4 6.6Z" />
		</svg>
		<p class="aviso" class:ve={exportado} aria-hidden="true">
			<span>✓</span> Página lista: <b>bruma.html</b>
		</p>
	</div>
</figure>

<style>
	/*
	 * Todo se mide en «u»: una unidad del editor original. El marco mide 1200 u de ancho en
	 * computadora y 420 u en celular, así que la reproducción se escala sola con su contenedor.
	 */
	.eidos {
		container: eidos / inline-size;
		margin: 0;
		--fondo: #0e091d;
		--panel: rgba(23, 17, 43, 0.82);
		--borde: rgba(212, 191, 255, 0.16);
		--texto: #faf5ec;
		--suave: #cbc1e1;
		--oro: #f3c476;
		--violeta: #9b6bff;
		--marfil: #f7f1e6;
		--verde: #1f3a2a;
		--curva: var(--curva-nini, cubic-bezier(0.16, 1, 0.3, 1));
		--serif: 'Iowan Old Style', 'Palatino Linotype', 'URW Palladio L', P052, Georgia, serif;
	}
	.marco {
		--u: calc(100cqw / 1200);
		position: relative;
		height: calc(760 * var(--u));
		overflow: hidden;
		border-radius: calc(22 * var(--u));
		background:
			radial-gradient(circle, rgba(201, 179, 255, 0.13) 1px, transparent 1.4px) 0 0 / calc(22 * var(--u)) calc(22 * var(--u)),
			var(--fondo);
		color: var(--texto);
		font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
		font-size: calc(15 * var(--u));
		box-shadow: 0 1.5rem 3rem -1.5rem #000c;
		transition: opacity 500ms ease;
		user-select: none;
	}
	.marco.desvanecer {
		opacity: 0.25;
	}
	svg {
		display: block;
		flex: none;
	}
	b {
		font-weight: inherit;
	}

	/* Barra superior */
	.barra {
		position: absolute;
		z-index: 3;
		top: calc(14 * var(--u));
		left: calc(40 * var(--u));
		right: calc(40 * var(--u));
		height: calc(54 * var(--u));
		display: flex;
		align-items: center;
		gap: calc(8 * var(--u));
		padding: 0 calc(8 * var(--u)) 0 calc(14 * var(--u));
		border: 1px solid var(--borde);
		border-radius: calc(18 * var(--u));
		background: rgba(23, 17, 43, 0.92);
		box-shadow: 0 calc(18 * var(--u)) calc(50 * var(--u)) calc(-24 * var(--u)) rgba(4, 2, 10, 0.9);
	}
	.barra :is(.historia, .vista, .previa, .exportar, .mas) svg,
	.creacion svg {
		width: calc(20 * var(--u));
		height: calc(20 * var(--u));
		fill: none;
		stroke: currentColor;
		stroke-width: 1.7;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.marca {
		display: flex;
		align-items: center;
		gap: calc(4 * var(--u));
	}
	.marca svg {
		height: calc(22 * var(--u));
		width: auto;
	}
	.marca i {
		font-family: 'Cormorant Garamond', var(--serif);
		color: var(--oro);
		font-size: calc(19 * var(--u));
	}
	.historia {
		display: flex;
		gap: calc(20 * var(--u));
		margin-left: calc(14 * var(--u));
		color: var(--suave);
		opacity: 0.75;
	}
	.vistas {
		display: flex;
		margin: 0 auto;
		padding: calc(3 * var(--u));
		border: 1px solid var(--borde);
		border-radius: calc(14 * var(--u));
		background: rgba(11, 7, 24, 0.6);
	}
	.vista {
		display: flex;
		align-items: center;
		gap: calc(7 * var(--u));
		padding: calc(7 * var(--u)) calc(14 * var(--u));
		border-radius: calc(10 * var(--u));
		color: var(--suave);
		font-size: calc(16 * var(--u));
		transition:
			background 250ms ease,
			color 250ms ease;
	}
	.vista.activa {
		background: var(--violeta);
		color: #fff;
		box-shadow: 0 calc(6 * var(--u)) calc(18 * var(--u)) calc(-8 * var(--u)) rgba(157, 107, 255, 0.9);
	}
	.fin {
		display: flex;
		align-items: center;
		gap: calc(16 * var(--u));
	}
	.previa,
	.exportar {
		display: flex;
		align-items: center;
		gap: calc(7 * var(--u));
		font-size: calc(16 * var(--u));
	}
	.exportar {
		padding: calc(9 * var(--u)) calc(16 * var(--u));
		border-radius: calc(12 * var(--u));
		background: var(--oro);
		color: #1d162b;
		font-weight: 650;
	}
	.mas {
		color: var(--suave);
	}

	/* Lienzo con la página */
	.mesa {
		position: absolute;
		inset: calc(84 * var(--u)) 0 0;
		display: flex;
		justify-content: center;
	}
	.hoja {
		position: relative;
		width: calc(1120 * var(--u));
		height: calc(760 * var(--u));
		overflow: hidden;
		border-radius: calc(12 * var(--u)) calc(12 * var(--u)) 0 0;
		background: var(--marfil);
		color: var(--verde);
		font-family: var(--serif);
		cursor: pointer;
		transition:
			width 700ms var(--curva),
			color 400ms var(--curva);
	}

	/* Cada bloque aparece con un pequeño salto y se marca como seleccionado. */
	.ve,
	:is(.b-nav, .b-heroe, .b-datos, .pequeno, .titulo, .bajada, .cta, img) {
		transition:
			opacity 380ms ease,
			translate 480ms var(--curva),
			outline-color 200ms ease;
	}
	:is(.b-nav, .b-heroe, .b-datos, .pequeno, .bajada, .cta, img):not(.ve) {
		opacity: 0;
		translate: 0 calc(14 * var(--u));
	}
	.titulo:not(.ve) {
		opacity: 0;
	}
	.sel {
		outline: calc(2 * var(--u)) solid var(--violeta);
		outline-offset: calc(4 * var(--u));
	}
	/* Las columnas vacías se ven mientras se llenan, como en el editor. */
	.b-heroe .col {
		outline: 1px dashed transparent;
		transition: outline-color 300ms ease;
	}
	.b-heroe.ve.sel .col {
		outline-color: rgba(155, 107, 255, 0.55);
	}

	.b-nav {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: calc(26 * var(--u)) calc(52 * var(--u));
	}
	.b-nav strong {
		font-size: calc(38 * var(--u));
		font-weight: 700;
	}
	.menu {
		display: flex;
		gap: calc(44 * var(--u));
		font-size: calc(17 * var(--u));
	}
	.b-heroe {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: calc(44 * var(--u));
		align-items: start;
		padding: calc(18 * var(--u)) calc(52 * var(--u)) calc(56 * var(--u));
	}
	.col {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: calc(18 * var(--u));
		min-height: calc(330 * var(--u));
	}
	p {
		margin: 0;
	}
	.pequeno {
		color: #8a3a1e;
		font-weight: 600;
		letter-spacing: 0.22em;
		font-size: calc(16 * var(--u));
		margin-top: calc(12 * var(--u));
	}
	.titulo {
		min-height: 1.9em;
		font-size: calc(84 * var(--u));
		font-weight: 700;
		line-height: 0.95;
		letter-spacing: -0.02em;
	}
	.caret {
		display: inline-block;
		width: calc(3 * var(--u));
		height: 0.8em;
		margin-left: calc(4 * var(--u));
		vertical-align: -0.05em;
		background: var(--violeta);
		opacity: 0;
	}
	.caret.escribe {
		opacity: 1;
	}
	.bajada {
		font-style: italic;
		font-size: calc(23 * var(--u));
		color: #3c3a33;
	}
	.cta {
		align-self: stretch;
		padding: calc(13 * var(--u)) calc(28 * var(--u));
		border-radius: 999px;
		background: var(--verde);
		color: var(--marfil);
		font-size: calc(19 * var(--u));
	}
	img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 16 / 11;
		object-fit: cover;
		border-radius: calc(6 * var(--u));
		background: #c9c6c0;
	}
	.b-datos {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: calc(36 * var(--u));
		padding: calc(44 * var(--u)) calc(52 * var(--u));
		background: #ece4d4;
	}
	.b-datos div {
		display: flex;
		flex-direction: column;
		gap: calc(8 * var(--u));
	}
	.b-datos strong {
		font-size: calc(27 * var(--u));
	}
	.b-datos span {
		color: #3c3a33;
		font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
		font-size: calc(15 * var(--u));
		line-height: 1.5;
	}
	.etiqueta {
		position: absolute;
		top: calc(8 * var(--u));
		right: calc(8 * var(--u));
		padding: calc(3 * var(--u)) calc(9 * var(--u));
		border-radius: calc(7 * var(--u));
		background: var(--violeta);
		color: #fff;
		font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
		font-size: calc(13 * var(--u));
		font-weight: 600;
	}

	/* Vista «Celular»: la misma página en una sola columna. */
	.hoja.celular {
		width: calc(390 * var(--u));
	}
	.celular .b-nav {
		padding: calc(20 * var(--u)) calc(24 * var(--u));
	}
	.celular .b-nav strong {
		font-size: calc(30 * var(--u));
	}
	.celular .menu {
		display: none;
	}
	.celular .b-heroe {
		grid-template-columns: 1fr;
		gap: calc(18 * var(--u));
		padding: calc(10 * var(--u)) calc(24 * var(--u)) calc(32 * var(--u));
	}
	.celular .col {
		min-height: 0;
		gap: calc(14 * var(--u));
	}
	.celular .pequeno {
		font-size: calc(13 * var(--u));
		margin-top: 0;
	}
	.celular .titulo {
		font-size: calc(50 * var(--u));
	}
	.celular .bajada {
		font-size: calc(19 * var(--u));
	}
	.celular .cta {
		font-size: calc(17 * var(--u));
	}
	.celular .b-datos {
		grid-template-columns: 1fr;
		gap: calc(18 * var(--u));
		padding: calc(28 * var(--u)) calc(24 * var(--u));
	}

	/* Barra de creación flotante */
	.creacion {
		position: absolute;
		z-index: 3;
		bottom: calc(22 * var(--u));
		left: 50%;
		translate: -50% 0;
		display: flex;
		align-items: center;
		gap: calc(4 * var(--u));
		padding: calc(8 * var(--u)) calc(10 * var(--u));
		border: 1px solid var(--borde);
		border-radius: calc(20 * var(--u));
		background: rgba(36, 28, 60, 0.94);
		box-shadow: 0 calc(20 * var(--u)) calc(48 * var(--u)) calc(-20 * var(--u)) rgba(4, 2, 10, 0.95);
	}
	.herramienta {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: calc(5 * var(--u));
		min-width: calc(70 * var(--u));
		padding: calc(7 * var(--u)) calc(6 * var(--u));
		border-radius: calc(12 * var(--u));
		color: var(--suave);
		font-size: calc(13 * var(--u));
		transition:
			background 150ms ease,
			scale 150ms ease;
	}
	.herramienta svg {
		color: #c9b3ff;
	}
	.herramienta.toca {
		background: rgba(155, 107, 255, 0.28);
		scale: 0.94;
	}
	.raya {
		align-self: stretch;
		width: 1px;
		margin: calc(4 * var(--u)) calc(4 * var(--u));
		background: var(--borde);
	}

	/* Cursor de la persona que arma la página */
	.aviso {
		position: absolute;
		z-index: 4;
		right: calc(18 * var(--u));
		top: calc(64 * var(--u));
		display: flex;
		align-items: center;
		gap: calc(8 * var(--u));
		margin: 0;
		padding: calc(10 * var(--u)) calc(14 * var(--u));
		border-radius: calc(10 * var(--u));
		background: #1d162b;
		color: #f4eefc;
		font-size: calc(15 * var(--u));
		box-shadow: 0 calc(10 * var(--u)) calc(28 * var(--u)) calc(-10 * var(--u)) #000a;
		opacity: 0;
		translate: 0 calc(-10 * var(--u));
		transition:
			opacity 260ms ease,
			translate 420ms var(--curva);
	}
	.aviso span {
		display: grid;
		place-items: center;
		width: calc(20 * var(--u));
		height: calc(20 * var(--u));
		border-radius: 50%;
		background: #4fd1c5;
		color: #10201d;
		font-weight: 700;
	}
	.aviso.ve {
		opacity: 1;
		translate: 0 0;
	}
	.cursor {
		position: absolute;
		z-index: 5;
		top: 0;
		left: 0;
		width: calc(26 * var(--u));
		height: calc(26 * var(--u));
		margin: calc(-3 * var(--u)) 0 0 calc(-4 * var(--u));
		fill: #fff;
		stroke: #1d162b;
		stroke-width: 1.4;
		stroke-linejoin: round;
		filter: drop-shadow(0 2px 3px #0008);
		opacity: 0;
		transition:
			translate 420ms var(--curva),
			opacity 300ms ease,
			scale 120ms ease;
	}
	.cursor.visible {
		opacity: 1;
	}
	.cursor.clic {
		scale: 0.82;
	}

	/* En un contenedor angosto el editor se ve como en un celular, igual que Eidos. */
	@container eidos (max-width: 34rem) {
		.marco {
			--u: calc(100cqw / 420);
			height: calc(640 * var(--u));
		}
		.barra {
			left: calc(10 * var(--u));
			right: calc(10 * var(--u));
			height: calc(48 * var(--u));
			gap: calc(4 * var(--u));
			padding: 0 calc(6 * var(--u)) 0 calc(10 * var(--u));
		}
		.marca svg {
			height: calc(18 * var(--u));
		}
		.historia,
		.vista b,
		.previa,
		.mas {
			display: none;
		}
		.exportar b {
			display: none;
		}
		.exportar {
			padding: calc(8 * var(--u));
		}
		.vista {
			padding: calc(6 * var(--u)) calc(10 * var(--u));
		}
		/* Aquí siempre está en «Celular». */
		.vista[data-vista='computadora'] {
			background: none;
			box-shadow: none;
			color: var(--suave);
		}
		.vista[data-vista='celular'] {
			background: var(--violeta);
			color: #fff;
		}
		.mesa {
			inset: calc(72 * var(--u)) calc(12 * var(--u)) 0;
		}
		.hoja {
			width: 100%;
		}
		.b-nav {
			padding: calc(20 * var(--u)) calc(24 * var(--u));
		}
		.b-nav strong {
			font-size: calc(30 * var(--u));
		}
		.menu {
			display: none;
		}
		.b-heroe {
			grid-template-columns: 1fr;
			gap: calc(18 * var(--u));
			padding: calc(10 * var(--u)) calc(24 * var(--u)) calc(32 * var(--u));
		}
		.col {
			min-height: 0;
			gap: calc(14 * var(--u));
		}
		.pequeno {
			font-size: calc(13 * var(--u));
			margin-top: 0;
		}
		.titulo {
			font-size: calc(50 * var(--u));
		}
		.bajada {
			font-size: calc(19 * var(--u));
		}
		.cta {
			font-size: calc(17 * var(--u));
		}
		.b-datos {
			grid-template-columns: 1fr;
			gap: calc(18 * var(--u));
			padding: calc(28 * var(--u)) calc(24 * var(--u));
		}
		.creacion {
			bottom: calc(14 * var(--u));
			gap: 0;
			padding: calc(6 * var(--u));
		}
		.herramienta {
			min-width: calc(54 * var(--u));
			font-size: calc(11 * var(--u));
		}
	}
</style>
