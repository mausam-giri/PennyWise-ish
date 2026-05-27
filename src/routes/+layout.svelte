<script lang="ts">
	import '../app.css';
	import { useShareTarget } from '$lib/share';

	let { children } = $props();

	// Initialize share target listener at the root layout
	useShareTarget();
</script>

{@render children()}
