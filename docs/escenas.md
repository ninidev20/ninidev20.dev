# Escenas de Inicio

La portada es una película contada con el scroll (spec, secciones 6 y 10). Cada escena es un componente en `src/lib/escenas/` envuelto en `Escena.svelte`, y `Pelicula.svelte` las pone en orden. La escena 1, `Despertar.svelte`, es el ejemplo de referencia.

| # | Escena | Componente | Qué se mueve |
| - | ------ | ---------- | ------------ |
| 1 | Despertar | `Despertar.svelte` | Tecleo de `nini.wake()`, Nini se enciende al cargar; sale con el scroll. |
| 2 | ¿Con quién hablas de esto? | `ConQuien.svelte` | Las burbujas del chat entran una a una (`.revelar`). |
| 3 | Todo abierto | `TodoAbierto.svelte` | Cada bloque de código entra, su candado se abre y el velo se aclara. |
| 4 | Nadie se queda fuera | `NadieFuera.svelte` | Los píxeles llegan desde fuera (`red.ts`) y después se trazan las líneas. |
| 5 | Construir, aprender, divertirse | `Pilares.svelte` | Las tres tarjetas entran una por una (`.revelar`). |
| 6 | La prueba | `LaPrueba.svelte` | Las tarjetas de proyectos (de `src/content/proyectos/`) entran una por una (`.revelar`). |

La escena 6 muestra por ahora los proyectos; las últimas entradas de la bitácora y la escena 7 (Final) llegan con el ticket #7.

## Cómo se arma una escena

```svelte
<Escena id="todo-abierto" titulo="todo-abierto-titulo" class="todo-abierto">
	<div class="escenario">
		<h2 id="todo-abierto-titulo">Todo el software, abierto.</h2>
		…
	</div>
</Escena>
```

- `id`: ancla de la escena (`/#todo-abierto`).
- `titulo`: id del encabezado que la nombra (`aria-labelledby`). La escena 1 lleva el único `h1`; las demás, `h2`.
- `Escena` mide como mínimo una pantalla (`100svh`), recorta lo decorativo que se sale por los lados (`overflow-x: clip`) y declara la línea de tiempo `--escena`, que avanza mientras la escena cruza la pantalla.

## Revelar al bajar

`revelar.css` (lo importa `Escena.svelte`) da la clase `.revelar`: sus hijos directos entran (suben y aparecen) cuando el bloque llega a la pantalla. En cada hijo se puede poner `--orden` para escalonarlos, `--revelar-y` (desde dónde sube, `2rem` por defecto) y `--revelar-escala` (desde qué tamaño crece).

```svelte
<div class="texto revelar">
	<h2 id="pilares-titulo">…</h2>
	<p style="--orden: 1">…</p>
</div>
```

Si lo que entra debe ser el propio bloque, envuélvelo: `.revelar` mide su línea de tiempo y no se mueve.

## Reglas de las animaciones

Los tests de `src/lib/escenas/reglas.test.ts` revisan las tres primeras en todo `src/`.

1. **Solo `transform` y `opacity`** dentro de los `@keyframes`.
2. **Todo dentro de `@media (prefers-reduced-motion: no-preference)`.** Con movimiento reducido no corre ninguna animación.
3. **Lo atado al scroll, además dentro de `@supports (animation-timeline: view())`.** Usa las propiedades largas, porque `animation:` reinicia `animation-timeline`:
   ```css
   animation-name: salir;
   animation-timing-function: linear;
   animation-fill-mode: both;
   animation-timeline: --escena;
   animation-range: exit 0% exit 60%;
   ```
4. **El estado final es el CSS normal.** Los `@keyframes` describen de dónde viene cada cosa (`from`) y se usa `fill-mode: both`. Así, sin animaciones (movimiento reducido, navegador viejo, sin CSS de scroll) la escena se ve completa y legible.
5. **Un elemento, una animación de `transform`.** Si algo entra al cargar y además sale con el scroll, van en elementos anidados (en Despertar: `.nini` sale, `.encendido` entra y `.flotar` flota). Por lo mismo, el elemento que declara un `view-timeline` no se mueve: se anima un hijo (en Todo abierto, el `li.bloque` mide y su `.tarjeta` entra).
6. **Sin JavaScript.** Todo el contenido está en el HTML prerenderizado e Inicio no carga JS (`src/routes/+page.ts` tiene `csr = false`).
7. **El scroll es del usuario.** Nada de `scroll-snap` obligatorio, `overflow: hidden` en el body ni escuchar la rueda: las animaciones siguen al scroll, no lo frenan.

## Nini dentro de una escena

`nini.ts` prepara `static/brand/nini.svg` para incrustarlo (`niniDecorativa`): lo marca `aria-hidden` y comprueba en el build que siguen todas las capas que se animan (`CAPAS_NINI`). Para mover una capa con CSS:

- Rotar o escalar una pieza sobre su centro: `transform-box: fill-box; transform-origin: center`.
- Mover varias piezas juntas (las dos mitades del anillo): `transform-box: view-box` y un `transform-origin` en unidades del `viewBox` (1254 × 1254). El centro del anillo es `648px 746px`.
- Los estilos van con `:global(#nini-…)` dentro de un contenedor de la escena, porque el SVG entra con `{@html}`.

## Tiempos de la escena 1

Todo el encendido cuelga de `--enter` (cuando termina de teclearse `nini.wake()`, 845 ms). El titular aparece a `--enter + 420 ms`. Si se alarga la intro, vigilar el LCP: el titular es el elemento más grande y el presupuesto es de 2,5 s en 4G móvil.
