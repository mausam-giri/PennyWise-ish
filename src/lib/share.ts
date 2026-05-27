import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { goto } from '$app/navigation';

export function useShareTarget() {
	onMount(() => {
		const listener = CapacitorShareTarget.addListener('shareReceived', async (event) => {
			if (event.files && event.files.length > 0) {
				const file = event.files[0];
				// Only process images and PDFs (though OCR plugin might only support images)
				if (file.mimeType.startsWith('image/') || file.mimeType === 'application/pdf') {
					const data = await processReceipt(file.uri);

					// Construct query params
					const params = new URLSearchParams();
					if (data.amount.value) params.append('amount', data.amount.value);
					if (data.paid_to.value) params.append('title', data.paid_to.value);
					if (data.date_time.value) params.append('date', data.date_time.value);

					// Navigate to new expense page with pre-filled data
					goto(`/expenses/new?${params.toString()}`);
				}
			}
		});

		return () => {
			// Proper cleanup for Capacitor listeners
			listener.then(l => l.remove());
		};
	});
}
