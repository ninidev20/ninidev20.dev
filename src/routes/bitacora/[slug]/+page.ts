import { error } from '@sveltejs/kit';
import { entradas } from '#lib/bitacora.ts';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => entradas.map((e) => ({ slug: e.slug }));

export const load: PageLoad = ({ params }) => {
	const entrada = entradas.find((e) => e.slug === params.slug);
	if (!entrada) error(404, 'Esa entrada no existe.');
	return { entrada };
};
