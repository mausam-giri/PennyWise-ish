<script lang="ts">
	import { onMount } from 'svelte';
	import { useShareTarget } from '$lib/share';
	import '../app.css';

	let { children } = $props();

	onMount(() => {
		useShareTarget();
	});
</script>

{@render children()}
