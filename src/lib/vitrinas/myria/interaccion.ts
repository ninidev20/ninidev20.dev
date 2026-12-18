// Lo que la portada le cuenta a la escena de Myria mientras la miras: hacia dónde apunta el
// mouse (o hacia dónde inclinas el celular). Es un objeto compartido y sin dependencias, para que
// la escena 3D lo lea sin que la portada cargue Three.

export const interaccionMyria = {
  /** Puntero o inclinación, de −1 a 1 en cada eje. */
  mirarX: 0,
  mirarY: 0,
};
