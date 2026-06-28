<script lang="ts">
	import { useShareTarget } from '$lib/share';
	import '../app.css';
	let { children } = $props();

	useShareTarget();
</script>

{@render children()}
