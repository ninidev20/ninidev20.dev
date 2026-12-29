// El adaptador de SvelteKit para Cloudflare, más una clase de Durable Object: por sí solo no deja sumar ninguna
// (la 10.0.0 ignora `entrypoint`). La web queda como la arma él, en web.js, y delante va una entrada propia
// que atiende el timbre de los amigos y saca su clase. Si algún día el adaptador lo permite, esto se borra.
import fs from 'node:fs';
import path from 'node:path';
import { getWorkerBundleDir } from '@cloudflare/build-output-utils';
import adapter from '@sveltejs/adapter-cloudflare';
import { build } from 'vite';

export default function adaptador(): ReturnType<typeof adapter> {
	const de = adapter();
	return {
		...de,
		name: 'ninidev20-cloudflare',
		async adapt(b) {
			await de.adapt(b);
			const donde = getWorkerBundleDir(process.cwd());
			fs.renameSync(path.join(donde, 'index.js'), path.join(donde, 'web.js'));
			await build({
				configFile: false,
				logLevel: 'warn',
				publicDir: false,
				resolve: { alias: { '#lib': path.resolve('src/lib') } },
				build: {
					outDir: donde,
					emptyOutDir: false,
					target: 'esnext',
					minify: false,
					lib: { entry: path.resolve('src/lib/amigos/entrada.ts'), formats: ['es'], fileName: () => 'index.js' },
					rolldownOptions: { external: ['cloudflare:workers', './web.js'] }
				}
			});
		}
	};
}
