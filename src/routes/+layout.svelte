<script lang="ts">
	import '../app.css';
	import { useShareTarget } from '$lib/share';
	import { onMount } from 'svelte';

	let { children } = $props();

	onMount(() => {
		useShareTarget();
	});
</script>

{@render children()}
