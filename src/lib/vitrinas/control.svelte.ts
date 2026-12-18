// SPDX-License-Identifier: AGPL-3.0-or-later
// Lo que se ve y se toca al lado de cada demo: una línea de código que dice lo que la demo está
// haciendo y un botón que la cambia de verdad. Es un objeto compartido y sin dependencias, así la
// portada lo muestra desde el primer render y las demos (que se bajan después) lo leen y lo
// actualizan sin que la portada cargue su código.

export type EstadoZorro = "quieto" | "caminar" | "correr";

export const control = $state({
  myria: {
    /** Giro que le dio la persona a la isla, en grados (arrastrando o con el botón). */
    giro: 0,
    /** Pedidos de giro con el botón; la escena los suaviza. */
    pedidos: 0,
  },
  eidos: {
    /** Lo último que hizo el editor, como lo diría el código. */
    accion: "pagina.agregar('Título')",
    /** Paleta de la página de ejemplo. */
    tema: 0,
  },
  kinetra: {
    estado: "caminar" as EstadoZorro,
    direccion: "E",
    /** Lo que eligió la persona con el botón (gana sobre el guion del scroll). */
    forzado: null as EstadoZorro | null,
  },
});

/** Paletas de la página «Bruma» de Eidos: nombre y color principal. */
export const TEMAS_BRUMA = [
  { nombre: "bosque", color: "#1f3a2a" },
  { nombre: "terracota", color: "#8a3b22" },
  { nombre: "pacifico", color: "#1d3d63" },
] as const;
