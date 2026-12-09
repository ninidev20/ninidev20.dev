# Nini en SVG por capas

`static/brand/nini.svg` es Nini vectorizada a partir del logo original `static/brand/nini.png` (1254×1254). Usa el mismo sistema de coordenadas que el PNG (`viewBox="0 0 1254 1254"`) y no incrusta imágenes raster. Cada parte está en su propio grupo con un id estable, para animarla por separado.

- Peso: **26 KB** sin comprimir (9,3 KB con gzip). Son 21 paths, 7 rects (el fondo y los 6 píxeles), 19 degradados y 2 filtros.
- Colores medidos en el PNG: fondo y contornos `#050110`, blancos con un toque lavanda y violetas entre `#7020f6` y `#d865fb`.

## Capas

Los grupos se pintan en este orden, del fondo hacia el frente:

| id | Qué contiene |
|---|---|
| `nini-fondo` | Rectángulo `#050110` de 1254×1254. Se puede ocultar (ver abajo). |
| `nini-anillo-atras` | Las dos puntas del anillo orbital: la de arriba a la derecha (con su brillo rosado) y la de la izquierda, que se mete detrás del auricular. |
| `nini-cresta` | Silueta negra de la cresta, los dos picos violetas y sus dos filos de luz. |
| `nini-casco` | Silueta negra de la cabeza (contorno tipo sticker de 14 px y juntas negras entre piezas). Encima van el casco blanco, el panel violeta del lado derecho y las dos aletas inferiores. |
| `nini-auricular` | Fondo negro, pared interior violeta, centro violeta y aro blanco. |
| `nini-visor` | Visor negro y su reflejo violeta. |
| `nini-ojo-izq` | Ojo «^» que se ve a la **izquierda de la imagen** (del lado del auricular), con brillo. |
| `nini-ojo-der` | Ojo «^» que se ve a la **derecha de la imagen**, con brillo. |
| `nini-anillo-frente` | Arco del anillo que pasa por delante (abajo), con el corte negro que lo separa de la aleta. |
| `nini-destello` | Estrella de 4 puntas, con brillo. |
| `nini-pixeles` | Los 6 píxeles: 3 arriba a la izquierda y 3 abajo a la derecha (`rect` redondeados). |

Detalles para animar:

- **Partes ocultas reconstruidas.** Debajo del anillo, la aleta inferior sigue hasta la cabeza, así que sin el anillo se ve completa (ver `sin-fondo.webp`, tercera imagen). Debajo de los ojos está el visor entero, y debajo del visor, la silueta negra.
- Las piezas del anillo comparten un degradado en coordenadas absolutas. Por eso no se nota ninguna costura entre `nini-anillo-atras` y `nini-anillo-frente`, que se solapan 1,5°.
- Los ids de degradados y filtros llevan el prefijo `nini-` (`nini-g-…`, `nini-f-…`) para no chocar con otros ids si el SVG se incrusta en una página.
- Para rotar o escalar un grupo con CSS sobre su propio centro, usa `transform-box: fill-box; transform-origin: center`.

## Brillo de ojos y destello

El brillo es un **filtro SVG**. No se usan trazos duplicados.

- `nini-f-ojo` (los dos ojos) y `nini-f-destello` (el destello) siguen el mismo esquema. Primero se desenfoca el alfa de la forma con dos `feGaussianBlur`: uno estrecho, para el borde violeta intenso, y otro ancho, para el halo. Los dos se suman con `feComposite operator="arithmetic"` y se pintan de violeta con `feColorMatrix`. Al final, `feMerge` pone la forma original encima.
- Los parámetros (desviaciones, pesos y color) se ajustaron con Nelder-Mead para minimizar la diferencia con el halo del PNG.
- El anillo, la cresta y los píxeles **no** llevan filtro. En el PNG tienen un halo casi imperceptible y, en un elemento tan grande como el anillo, el filtro saldría caro al animar.

## Versión sin fondo

Es el mismo archivo con `nini-fondo` oculto. Se puede ocultar de tres formas:

1. **Como archivo**, con el fragmento `#nini-sin-fondo`, que activa una regla interna (`:target`) que oculta el fondo:
   ```html
   <img src="/brand/nini.svg#nini-sin-fondo" alt="Nini">
   ```
   También sirve en CSS: `background: url(/brand/nini.svg#nini-sin-fondo)`. Se comprobó en Chrome (en `<img>` y en `background`); no se probó en Safari ni en Firefox.
2. **Con el SVG incrustado** en el HTML, con CSS: `#nini-fondo { display: none; }`.
3. **Como archivo aparte**, borrando el grupo `<g id="nini-fondo">…</g>`.

Sin fondo, la cabeza y la cresta conservan su contorno negro, así que sobre fondos claros Nini se ve como un sticker. El anillo, el destello y los píxeles no tienen contorno, igual que en el logo.

## Métricas

Se compara el render del SVG con el PNG. **Dif. media** es la diferencia absoluta media por canal, en una escala de 0 a 255. **IoU** mide cuánto coinciden las máscaras de blanco, violeta y negro, clasificadas con los mismos umbrales en los dos renders. A 1254 px se compara sin remuestrear; a los demás tamaños, el PNG se reduce con Lanczos. Los valores exactos están en `metricas.json`.

| Render | Dif. media | PSNR | IoU blanco | IoU violeta | IoU negro |
|---|---|---|---|---|---|
| Chrome, 1254 px | 1,72 | 34,5 dB | 0,991 | 0,975 | 0,998 |
| rsvg, 1254 px | 1,68 | 34,9 dB | 0,991 | 0,978 | 0,998 |
| Chrome, 1024 px | 1,74 | 34,7 dB | 0,990 | 0,974 | 0,998 |
| Chrome, 256 px | 2,02 | 33,6 dB | 0,982 | 0,949 | 0,996 |
| Chrome, 64 px | 4,22 | 27,9 dB | 0,909 | 0,841 | 0,987 |
| Chrome 1254 reducido a 64 px | 1,02 | 39,9 dB | 0,995 | 0,969 | 0,997 |

A 64 px casi toda la diferencia viene del antialiasing. Si el render de 1254 px se reduce con el mismo filtro que el PNG, la coincidencia sube a 39,9 dB (última fila). Chrome y rsvg (librsvg) dan casi el mismo resultado: entre ellos difieren 0,17 de media.

## Comparaciones

- Lado a lado (PNG | SVG): [64 px](lado-a-lado-64.webp) · [256 px](lado-a-lado-256.webp) · [1024 px](lado-a-lado-1024.webp)
- Superpuestos (mezcla al 50 %, bordes del SVG sobre el PNG y diferencia ×4): [64 px](superpuesto-64.webp) · [256 px](superpuesto-256.webp) · [1024 px](superpuesto-1024.webp)
- [Sin fondo y sin anillo](sin-fondo.webp)
- [Despiece: cada capa sola](capas.webp)

![PNG y SVG a 1024 px](lado-a-lado-1024.webp)
![Superpuestos a 256 px](superpuesto-256.webp)
![Despiece por capas](capas.webp)

## Diferencias conocidas con el PNG

- **Sombreado del anillo.** El PNG tiene un sombreado 3D a lo ancho del anillo: el lado izquierdo de la banda es más claro. El SVG usa un degradado a lo largo del anillo más un brillo en la punta superior. En la imagen de diferencia ×4 se ve sobre todo en la curva izquierda. Es la mayor fuente de error restante.
- **Texturas finas.** La cresta, el destello y el reflejo del visor tienen en el PNG matices finos (vetas de luz, un halo tenue bajo el reflejo) que el SVG simplifica con degradados lineales.
- **Bordes.** El PNG tiene los bordes algo suaves (unos 2 px de transición). El SVG los tiene nítidos, por eso en la diferencia aparecen líneas finas en todos los contornos.
- **Halos tenues.** No se reproducen los del anillo, la cresta y los píxeles (ver «Brillo»).
- **Paleta.** Los violetas son los medidos en el PNG, más saturados que los hex de la paleta de la spec (`#8B5CF6`, `#A78BFA`–`#C084FC`). Se priorizó la fidelidad al logo. El negro es `#050110`, el color real del PNG; la spec lo da como `#0A0612` aproximado.

## Cómo regenerar

Desde la raíz del repo:

```sh
pip install numpy scipy opencv-python scikit-image pillow potracer playwright
python3 docs/nini-svg/generador/generar.py    # escribe static/brand/nini.svg
python3 docs/nini-svg/generador/comparar.py   # métricas e imágenes de esta carpeta (requiere Chrome y rsvg-convert)
```

Cómo trabaja el generador:

1. **Segmentación.** Separa el PNG por color. Cada pieza se identifica con un punto semilla.
2. **Máscaras.** Construye a 4x la máscara de cada parte, incluidas las partes ocultas y las siluetas.
3. **Trazado.** Traza cada máscara con potrace y la reajusta a curvas Bézier (algoritmo de Schneider) con 0,15 px de tolerancia.
4. **Color.** Ajusta por mínimos cuadrados un degradado lineal a los píxeles de cada parte.

Las constantes que hay que tocar para cambiar el resultado están al principio de `generar.py`:

- `R`: grosor del contorno.
- `TOL`: precisión de las curvas.
- `BRILLO_*`: parámetros de los filtros de brillo.
- `ANG_A`, `ANG_B`: dónde se corta el anillo entre atrás y frente.
