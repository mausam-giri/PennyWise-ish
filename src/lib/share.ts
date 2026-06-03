import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { goto } from '$app/navigation';

export function useShareTarget() {
	onMount(() => {
		const listener = CapacitorShareTarget.addListener('shareReceived', async (event) => {
			if (event.files && event.files.length > 0) {
				const file = event.files[0];
				// Only process images via OCR
				if (file.mimeType.startsWith('image/')) {
					const data = await processReceipt(file.uri);
					// Redirect to /expenses/new with pre-filled data
					const params = new URLSearchParams();
					if (data.amount.value) params.set('amount', data.amount.value);
					if (data.paid_to.value) params.set('title', data.paid_to.value);
					if (data.date_time.value) params.set('date', data.date_time.value);

					goto(`/expenses/new?${params.toString()}`);
				} else {
					// For PDFs or other files, just go to new expense page
					goto('/expenses/new');
				}
			}
		});

		return () => {
			listener.then(l => l.remove());
		};
	});
}
