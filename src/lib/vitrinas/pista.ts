// SPDX-License-Identifier: AGPL-3.0-or-later
// Pista de una vitrina: el escenario de cada capítulo es más alto que su demo y la demo queda fija
// en el centro de la pantalla mientras lo recorres. Las demos leen aquí cuánto llevas recorrido,
// así su momento fuerte pasa con la vitrina centrada y entera, bajes lento o rápido.

export type Avance = {
  /** 0 cuando la vitrina asoma por abajo, 1 cuando queda fija en el centro. */
  llegada: number;
  /** 0 al quedar fija, 1 cuando se suelta y sigue la página. */
  fija: number;
  /** Las dos en una sola escala de 0 a 1 (0,5 = recién fijada). */
  total: number;
};

const QUIETO: Avance = { llegada: 1, fija: 1, total: 1 };

const limitar = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** Cuánto llevas de la pista que contiene a `el` (sin pista, como si ya la hubieras pasado). */
export function avancePista(el: Element): Avance {
  const pista = el.closest<HTMLElement>("[data-pista]");
  const fijo = pista?.querySelector<HTMLElement>(":scope > .fijo") ?? null;
  if (!pista || !fijo || getComputedStyle(fijo).position !== "sticky")
    return QUIETO;
  const r = pista.getBoundingClientRect();
  const alto = fijo.offsetHeight;
  const tope = parseFloat(getComputedStyle(fijo).top) || 0;
  const recorrido = Math.max(1, r.height - alto);
  const llegada = limitar((innerHeight - r.top) / Math.max(1, innerHeight - tope));
  const fija = limitar((tope - r.top) / recorrido);
  return { llegada, fija, total: (llegada + fija) / 2 };
}

/** Rampa suave entre `desde` y `hasta`. */
export function rampa(x: number, desde: number, hasta: number): number {
  const t = limitar((x - desde) / (hasta - desde));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/**
 * Centra la vitrina fija en la pantalla según su alto real, y deja su alto en `--alto-fijo` (en
 * computadora el texto del capítulo se fija a su lado con ese mismo alto).
 * Va en el primer render, sin esperar a que bajen las demos.
 */
export function fijarPista(pista: HTMLElement): () => void {
  const fijo = pista.querySelector<HTMLElement>(":scope > .fijo")!;
  const medir = () => {
    const alto = fijo.offsetHeight;
    const tope = Math.max(12, (innerHeight - alto) / 2);
    pista.style.setProperty("--tope-fijo", `${Math.max(8, Math.round(tope))}px`);
    pista.style.setProperty("--alto-fijo", `${alto}px`);
  };
  const ro = new ResizeObserver(medir);
  ro.observe(fijo);
  addEventListener("resize", medir);
  medir();
  return () => {
    ro.disconnect();
    removeEventListener("resize", medir);
  };
}
