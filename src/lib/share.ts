import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { goto } from '$app/navigation';

export function useShareTarget() {
	onMount(() => {
		const listenerPromise = CapacitorShareTarget.addListener('shareReceived', async (event) => {
			if (!event.files || event.files.length === 0) return;

			const file = event.files[0];

			// Only process images for OCR
			if (file.mimeType.startsWith('image/')) {
				try {
					const data = await processReceipt(file.uri);

					// Pre-fill amount, title, and date in the new expense form
					const params = new URLSearchParams({
						amount: data.amount.value,
						title: data.paid_to.value,
						date: data.date_time.value
					});

					goto(`/expenses/new?${params.toString()}`);
				} catch (error) {
					console.error('Error processing shared image:', error);
					goto('/expenses/new');
				}
			} else if (file.mimeType === 'application/pdf') {
				// For PDFs, we just redirect to the form (manual entry for now as ML Kit Text Recognition is for images)
				goto('/expenses/new');
			}
		});

		return () => {
			listenerPromise.then(l => l.remove());
		};
	});
}
