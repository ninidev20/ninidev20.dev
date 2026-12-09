<script lang="ts">
	import '@fontsource/space-grotesk/700.css';
	import '@fontsource/jetbrains-mono/500.css';
	import '../app.css';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

{@render children()}
