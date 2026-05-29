import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';

export function useShareTarget() {
	onMount(() => {
		const listenerPromise = CapacitorShareTarget.addListener('shareReceived', async (event) => {
			if (event.files && event.files.length > 0) {
				const file = event.files[0];
				// Process the shared file (image/PDF)
				const data = await processReceipt(file.uri);

				// Redirect to /expenses/new with pre-filled data
				// Using window.location for simplicity in a Capacitor environment
				const params = new URLSearchParams({
					amount: data.amount.value,
					title: data.paid_to.value,
					date: data.date_time.value
				});
				window.location.href = `/expenses/new?${params.toString()}`;
			}
		});

		return () => {
			listenerPromise.then(l => l.remove());
		};
	});
}
