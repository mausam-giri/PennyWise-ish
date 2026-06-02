import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { goto } from '$app/navigation';

export function useShareTarget() {
	onMount(() => {
		const listenerPromise = CapacitorShareTarget.addListener('shareReceived', async (event) => {
			if (event.files && event.files.length > 0) {
				const file = event.files[0];
				// ML Kit OCR plugin only supports images.
				// PDF support would require a native library or cloud API (prohibited by requirements).
				if (file.mimeType.startsWith('image/')) {
					try {
						// Use file.uri as provided by the plugin
						const data = await processReceipt(file.uri);

						// Redirect to /expenses/new with pre-filled data
						const params = new URLSearchParams({
							amount: data.amount.value,
							title: data.paid_to.value,
							date: data.date_time.value
						});

						goto(`/expenses/new?${params.toString()}`);
					} catch (error) {
						console.error('Error processing shared file:', error);
					}
				}
			}
		});

		return () => {
			listenerPromise.then(l => l.remove());
		};
	});
}
