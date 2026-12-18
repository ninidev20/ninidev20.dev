// Contrato de una vitrina: una demo viva de un producto (Myria en 3D, el editor de Eidos, el zorro de
// Kinetra) que se baja solo cuando su sección se acerca a la pantalla y reemplaza a su póster.

export type Demo = {
  /** Deja de dibujar (la sección salió de la pantalla o la pestaña se ocultó). */
  pausar(): void;
  reanudar(): void;
  destruir(): void;
};

export type Vitrina = {
  /**
   * Arma la demo dentro de `lienzo` y se cumple cuando ya dibujó su primer cuadro, para cambiar
   * el póster por la demo sin un hueco en blanco.
   */
  montar(lienzo: HTMLElement): Promise<Demo>;
};

/** WebGL 2 disponible (sin él, las vitrinas 3D se quedan con el póster). */
export function hayWebGL2(): boolean {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}
