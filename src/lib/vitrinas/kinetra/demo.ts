// SPDX-License-Identifier: AGPL-3.0-or-later
// Demo viva de Kinetra para la portada: el zorro de ejemplo con su rig y sus movimientos reales
// (el motor de poses de ninidev20/essia-kinetra), dibujado en canvas 2D. Se baja solo cuando la
// sección se acerca. Recorre «Montaje» con el esqueleto, camina, gira por las ocho direcciones
// y corre a medida que bajas (ver pista.ts); la barra de la línea de tiempo y la rejilla de direcciones siguen al zorro.
import { calcularPose, COLORES_PATA, CUADROS } from "./motor/pose.ts";
import type {
  Direccion,
  Estado,
  Movimientos,
  Pose,
  Rig,
} from "./motor/tipos.ts";
import rigJson from "./motor/rig.json";
import movimientosJson from "./motor/movimientos.json";
import type { Demo } from "../tipos.ts";
import { avancePista } from "../pista.ts";
import { control } from "../control.svelte.ts";

const rig = rigJson as unknown as Rig;
const movimientos = movimientosJson as unknown as Movimientos;

/** Piezas del zorro en un solo atlas: [x, y, ancho, alto] en el atlas y [x, y] en su lienzo de 384. */
export const ATLAS: Record<
  string,
  [number, number, number, number, number, number]
> = {
  "SE-cabeza": [0, 0, 205, 294, 132, 18],
  "S-cabeza": [207, 0, 207, 277, 87, 32],
  "E-cabeza": [416, 0, 203, 276, 161, 18],
  "NE-cabeza": [621, 0, 196, 260, 130, 19],
  "N-cabeza": [819, 0, 205, 213, 90, 16],
  "N-cola": [0, 296, 114, 155, 135, 215],
  "SE-cola": [116, 296, 116, 149, 38, 140],
  "E-cola": [234, 296, 133, 148, 42, 178],
  "NE-cola": [369, 296, 130, 142, 53, 191],
  "N-tronco": [501, 296, 155, 126, 113, 178],
  "pie-perfil": [658, 296, 74, 115, 153, 243],
  "pie-frente": [734, 296, 61, 111, 128, 238],
  "mano-frente": [797, 296, 49, 110, 136, 239],
  "SE-tronco": [848, 296, 142, 100, 128, 208],
  "NE-tronco": [0, 453, 150, 93, 129, 210],
  "E-tronco": [152, 453, 153, 91, 142, 207],
  "mano-perfil": [307, 453, 62, 87, 235, 253],
  "S-tronco": [371, 453, 151, 80, 116, 200],
};

const LADO = 384;
const VIOLETA = "#a07cff";

/** Guion en bucle: [estado, dirección o «giro», duración en ms, modo]. */
type Tramo = {
  estado: Estado;
  direccion: Direccion | "giro";
  ms: number;
  montaje?: boolean;
};
const GUION: Tramo[] = [
  { estado: "quieto", direccion: "E", ms: 2600, montaje: true },
  { estado: "caminar", direccion: "E", ms: 3200 },
  { estado: "caminar", direccion: "giro", ms: 8 * 1100 },
  { estado: "correr", direccion: "E", ms: 2600 },
];
const NOMBRE_ESTADO: Record<Estado, string> = {
  quieto: "Quieto",
  caminar: "Caminar",
  correr: "Correr",
};
/** Orden del giro, empezando y terminando mirando al este. */
const GIRO: Direccion[] = ["E", "SE", "S", "SW", "W", "NW", "N", "NE"];

function cargarAtlas(): Promise<HTMLImageElement> {
  return new Promise((listo, falla) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => listo(img);
    img.onerror = falla;
    img.src = "/vitrinas/kinetra/zorro.webp";
  });
}

/** Ajusta el tamaño interno de un canvas a su tamaño en pantalla. */
function ajustar(c: HTMLCanvasElement) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.round(c.clientWidth * dpr));
  const h = Math.max(1, Math.round(c.clientHeight * dpr));
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
}

function dibujar(
  ctx: CanvasRenderingContext2D,
  atlas: HTMLImageElement,
  pose: Pose,
  esqueleto: boolean,
  zoom = 1,
) {
  const { width: w, height: h } = ctx.canvas;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const s = (Math.min(w, h) / LADO) * zoom;
  const tx = (w - LADO * s) / 2;
  const ty = h - LADO * s - h * 0.02;
  for (const p of pose.piezas) {
    const a = ATLAS[p.textura];
    if (!a) continue;
    ctx.setTransform(s, 0, 0, s, tx, ty);
    ctx.transform(...p.matriz);
    ctx.filter = p.tono !== 1 ? `brightness(${p.tono})` : "none";
    ctx.drawImage(atlas, a[0], a[1], a[2], a[3], a[4], a[5], a[2], a[3]);
  }
  ctx.filter = "none";
  if (!esqueleto) return;
  // Montaje: los huesos del rig, finos y translúcidos encima del dibujo (sin las bolitas de las
  // articulaciones, que en tamaño chico tapaban al zorro).
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const v = (x: number, y: number) => [tx + x * s, ty + y * s] as const;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.globalAlpha = 0.55;
  for (const hueso of pose.huesos) {
    const j = hueso.id.startsWith("pata") ? +hueso.id.slice(4) : -1;
    ctx.strokeStyle = j >= 0 ? COLORES_PATA[j] : VIOLETA;
    ctx.lineWidth = Math.max(1.5, s * 2.2);
    ctx.beginPath();
    hueso.puntos.forEach(([x, y], k) =>
      k ? ctx.lineTo(...v(x, y)) : ctx.moveTo(...v(x, y)),
    );
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export async function montarKinetra(lienzo: HTMLElement): Promise<Demo> {
  // El HTML del editor ya está en la página; la demo solo toma sus canvas y rótulos.
  const raiz = lienzo.closest<HTMLElement>("[data-kinetra]")!;
  const principal = raiz.querySelector<HTMLCanvasElement>(
    "canvas[data-escenario]",
  )!;
  const minis = [
    ...raiz.querySelectorAll<HTMLCanvasElement>("canvas[data-direccion]"),
  ];
  const celdas = [...raiz.querySelectorAll<HTMLElement>("[data-celda]")];
  const cuadros = [...raiz.querySelectorAll<HTMLElement>("[data-cuadro]")];
  const rotuloEstado = raiz.querySelector<HTMLElement>("[data-estado]")!;
  const rotuloPie = raiz.querySelector<HTMLElement>("[data-pie]")!;
  const rotuloDireccion = raiz.querySelector<HTMLElement>(
    "[data-nombre-direccion]",
  )!;
  const modos = [...raiz.querySelectorAll<HTMLElement>("[data-modo]")];

  const atlas = await cargarAtlas();
  await atlas.decode().catch(() => {});
  const ctx = principal.getContext("2d")!;
  const ctxMinis = minis.map((c) => c.getContext("2d")!);

  const NOMBRES: Record<Direccion, string> = {
    N: "Norte",
    NE: "Noreste",
    E: "Este",
    SE: "Sureste",
    S: "Sur",
    SW: "Suroeste",
    W: "Oeste",
    NW: "Noroeste",
  };

  const total = GUION.reduce((s, t) => s + t.ms, 0);
  let reloj = 0;
  let ultimo = 0;
  let cuadro = 0;
  let acumulado = 0;
  let anterior = "";
  let marco = 0;
  let corriendo = false;

  function momento(t: number) {
    let resto = t % total;
    for (const tramo of GUION) {
      if (resto < tramo.ms) {
        const direccion =
          tramo.direccion === "giro"
            ? GIRO[
                Math.min(
                  GIRO.length - 1,
                  Math.floor(resto / (tramo.ms / GIRO.length)),
                )
              ]
            : tramo.direccion;
        return { ...tramo, direccion };
      }
      resto -= tramo.ms;
    }
    return { ...GUION[0], direccion: "E" as Direccion };
  }

  function cuadroDe(dt: number, estado: Estado) {
    acumulado += dt;
    const paso = movimientos[estado].ms;
    while (acumulado >= paso) {
      acumulado -= paso;
      cuadro = (cuadro + 1) % CUADROS;
    }
  }

  /** El guion del scroll, salvo que la persona haya elegido caminar o correr con el botón. */
  function momentoVisto(t: number) {
    const m = momento(t);
    const forzado = control.kinetra.forzado;
    return forzado ? { ...m, estado: forzado, montaje: false } : m;
  }

  function pintar() {
    const m = momentoVisto(reloj);
    ajustar(principal);
    dibujar(
      ctx,
      atlas,
      calcularPose(rig, movimientos, m.estado, m.direccion, cuadro),
      !!m.montaje,
      0.98,
    );
    minis.forEach((c, k) => {
      ajustar(c);
      const d = c.dataset.direccion as Direccion;
      dibujar(
        ctxMinis[k],
        atlas,
        calcularPose(rig, movimientos, m.estado, d, cuadro),
        false,
        1.05,
      );
    });
    const clave = `${m.estado}|${m.direccion}|${!!m.montaje}`;
    if (clave !== anterior) {
      anterior = clave;
      celdas.forEach((c) =>
        c.classList.toggle("activa", c.dataset.celda === m.direccion),
      );
      rotuloEstado.textContent = NOMBRE_ESTADO[m.estado];
      rotuloDireccion.textContent = NOMBRES[m.direccion];
      modos.forEach((b) =>
        b.classList.toggle(
          "activo",
          (b.dataset.modo === "montaje") === !!m.montaje,
        ),
      );
      raiz.classList.toggle("montaje", !!m.montaje);
      control.kinetra.estado = m.estado;
      control.kinetra.direccion = m.direccion;
    }
    cuadros.forEach((c, k) => c.classList.toggle("actual", k === cuadro));
    rotuloPie.textContent = `${m.montaje ? "Montaje" : "Animar"} · ${NOMBRE_ESTADO[m.estado]} · ${m.direccion} · cuadro ${cuadro + 1}`;
  }

  /**
   * El guion avanza con lo que bajas mientras el editor está fijo en el centro: montaje, caminar,
   * girar por las ocho direcciones y correr. El zorro sigue moviéndose aunque te detengas.
   */
  function relojDelScroll() {
    const t = avancePista(raiz).total;
    const k = Math.min(0.999, Math.max(0, (t - 0.28) / (0.95 - 0.28)));
    return k * total;
  }

  function bucle(ahora: number) {
    const dt = Math.min(100, ahora - (ultimo || ahora));
    ultimo = ahora;
    reloj = relojDelScroll();
    cuadroDe(dt, momentoVisto(reloj).estado);
    pintar();
    marco = requestAnimationFrame(bucle);
  }

  const alRedimensionar = () => pintar();
  reloj = relojDelScroll();
  addEventListener("resize", alRedimensionar);
  pintar();

  return {
    pausar() {
      if (!corriendo) return;
      corriendo = false;
      cancelAnimationFrame(marco);
    },
    reanudar() {
      if (corriendo) return;
      corriendo = true;
      ultimo = 0;
      marco = requestAnimationFrame(bucle);
    },
    destruir() {
      cancelAnimationFrame(marco);
      corriendo = false;
      removeEventListener("resize", alRedimensionar);
      raiz.classList.remove("montaje");
    },
  };
}

export default { montar: montarKinetra };
