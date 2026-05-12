import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';

export function useShareTarget() {
	onMount(() => {
		// In a real Capacitor app, we'd use a plugin like capacitor-share-target
		// or handle the intent in MainActivity.java and pass it to the webview.
		// For MVP, we'll provide a hook that could be triggered by the native side.
		(window as any).handleSharedFile = async (path: string) => {
			const data = await processReceipt(path);
			// Redirect to /expenses/new with pre-filled data
			window.location.href = `/expenses/new?amount=${data.amount}&title=${data.paid_to}&date=${data.date_time}`;
		};
	});
}
