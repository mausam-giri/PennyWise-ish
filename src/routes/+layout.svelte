<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { initShareTarget } from '$lib/share';

	let { children } = $props();

	onMount(() => {
		initShareTarget();
	});
</script>

{@render children()}
