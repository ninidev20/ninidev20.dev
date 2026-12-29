// Los instrumentos de ESSIA que todavía no existen. Los que ya se usan (Eidos y Kinetra) tienen su
// demo viva en la página. Kinetra ocupa el lugar de la animación, que en el plan de 2026 era de Aion.
export interface Instrumento {
	id: 'aurea' | 'gaia' | 'luma' | 'chroma';
	nombre: string;
	para: string;
}

export const horizonte: readonly Instrumento[] = [
	{ id: 'aurea', nombre: 'Aurea', para: 'Ilustración vectorial: curvas limpias y geometría.' },
	{ id: 'gaia', nombre: 'Gaia', para: 'Modelado 3D: volumen, objetos y espacios.' },
	{ id: 'luma', nombre: 'Luma', para: 'Imagen: luz, tono, capas y composición.' },
	{ id: 'chroma', nombre: 'Chroma', para: 'Color y letra: paletas y sistemas de diseño.' }
];

export const principios: readonly { titulo: string; texto: string }[] = [
	{ titulo: 'Tú decides', texto: 'La herramienta responde a tu mano y a tu ojo. El criterio es tuyo.' },
	{ titulo: 'Tus archivos son tuyos', texto: 'Los guardas en tu equipo y te llevas el resultado cuando quieras.' },
	{ titulo: 'Abierto de verdad', texto: 'El código está a la vista: puedes estudiarlo, cambiarlo y mejorarlo.' }
];
