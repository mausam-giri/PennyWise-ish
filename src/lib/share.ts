import { processReceipt } from '$lib/ocr';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { onMount } from 'svelte';
import { goto } from '$app/navigation';

export function useShareTarget() {
	onMount(() => {
		// Listen for files shared from other apps
		const listener = CapacitorShareTarget.addListener('shareReceived', async (event) => {
			if (event.files && event.files.length > 0) {
				const sharedFile = event.files[0];
				// Process the file (image or PDF) with OCR
				const data = await processReceipt(sharedFile.uri);

				// Redirect to expense creation with pre-filled details
				const params = new URLSearchParams({
					amount: data.amount.value,
					title: data.paid_to.value,
					date: data.date_time.value
				});

				goto(`/expenses/new?${params.toString()}`);
			}
		});

		return () => {
			listener.then(l => l.remove());
		};
	});
}
