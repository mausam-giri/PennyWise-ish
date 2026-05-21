<script lang="ts">
	import '../app.css';
	import { useShareTarget } from '$lib/share';

	let { children } = $props();

	useShareTarget();
</script>

{@render children()}
