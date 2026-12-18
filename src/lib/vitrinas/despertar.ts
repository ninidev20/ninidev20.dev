// Arranque perezoso de una vitrina: baja la demo cuando su sección se acerca, después de que la
// página terminó de cargar y en un momento ocioso, y la pausa al salir de pantalla. Sin
// IntersectionObserver, con movimiento reducido o sin WebGL 2 (si la demo lo necesita), no hace
// nada y se queda el póster.
import { hayWebGL2, type Demo, type Vitrina } from "./tipos.ts";

/** Margen para bajar la demo con tiempo: cuando la sección asoma, ya está en marcha. */
const CERCA = "150% 0px 150% 0px";

export function despertarVitrina(
  marco: HTMLElement,
  lienzo: HTMLElement,
  opciones: {
    cargar: () => Promise<Vitrina>;
    necesita3d?: boolean;
    alCambiar: (viva: boolean) => void;
  },
): (() => void) | undefined {
  if (typeof IntersectionObserver === "undefined") return;
  const reducido = matchMedia("(prefers-reduced-motion: reduce)");
  if (reducido.matches || (opciones.necesita3d && !hayWebGL2())) return;
  let demo: Demo | undefined;
  let cerrada = false;
  let visible = false;

  const aplicar = () => {
    if (!demo) return;
    if (visible && !document.hidden) demo.reanudar();
    else demo.pausar();
  };

  async function arrancar() {
    const modulo = await opciones.cargar();
    if (cerrada) return;
    const lista = await modulo.montar(lienzo);
    if (cerrada) return lista.destruir();
    demo = lista;
    opciones.alCambiar(true);
    aplicar();
  }

  const cerca = new IntersectionObserver(
    (entradas) => {
      if (!entradas.some((e) => e.isIntersecting)) return;
      cerca.disconnect();
      const ir = () => void arrancar().catch(() => {});
      // No le quita red ni CPU a la primera carga.
      const ocioso = () =>
        "requestIdleCallback" in window
          ? requestIdleCallback(ir, { timeout: 1500 })
          : setTimeout(ir, 200);
      if (document.readyState === "complete") ocioso();
      else addEventListener("load", ocioso, { once: true });
    },
    { rootMargin: CERCA },
  );
  const enPantalla = new IntersectionObserver((entradas) => {
    visible = entradas.some((e) => e.isIntersecting);
    aplicar();
  });
  cerca.observe(marco);
  enPantalla.observe(marco);
  document.addEventListener("visibilitychange", aplicar);
  const alCambiarMovimiento = () => {
    if (!reducido.matches) return;
    demo?.destruir();
    demo = undefined;
    opciones.alCambiar(false);
  };
  reducido.addEventListener("change", alCambiarMovimiento);

  return () => {
    cerrada = true;
    cerca.disconnect();
    enPantalla.disconnect();
    document.removeEventListener("visibilitychange", aplicar);
    reducido.removeEventListener("change", alCambiarMovimiento);
    demo?.destruir();
  };
}
