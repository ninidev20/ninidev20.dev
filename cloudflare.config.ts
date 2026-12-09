import { defineConfig } from 'cf/config';

export default defineConfig({
	worker: {
		name: 'ninidev20',
		compatibilityDate: '2026-12-09',
		domains: ['ninidev20.dev'],
		workersDev: true,
		previewUrls: true,
		observability: { enabled: true }
	}
});
