<script lang="ts">
	import '../app.css';
	import { useShareTarget } from '$lib/share';

	let { children } = $props();

	// Initialize Share Target listener
	useShareTarget();
</script>

{@render children()}
