// Lo que la portada le cuenta a la escena de Myria mientras la miras: cuánto has bajado por su
// sección y hacia dónde apunta el mouse (o hacia dónde inclinas el celular). Es un objeto
// compartido y sin dependencias, para que la escena 3D lo lea sin que la portada cargue Three.

export const interaccionMyria = {
  /** 0 cuando la sección entra por abajo, 1 cuando sale por arriba. */
  avance: 0,
  /** Puntero o inclinación, de −1 a 1 en cada eje. */
  mirarX: 0,
  mirarY: 0,
};
