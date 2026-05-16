<script lang="ts">
	import '../app.css';
	import { useShareTarget } from '$lib/share';

	let { children } = $props();

	// Initialize native share target listener
	useShareTarget();
</script>

{@render children()}
