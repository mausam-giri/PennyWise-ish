import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { goto } from '$app/navigation';

export function useShareTarget() {
	onMount(() => {
		const listenerPromise = CapacitorShareTarget.addListener('shareReceived', async (event) => {
			const { files } = event;
			if (files && files.length > 0) {
				const file = files[0];

				// Only process images for OCR, skip PDFs for now or just redirect
				if (file.mimeType.startsWith('image/')) {
					const data = await processReceipt(file.uri);

					// Redirect to /expenses/new with pre-filled data
					const params = new URLSearchParams();
					if (data.amount.value) params.set('amount', data.amount.value);
					if (data.paid_to.value) params.set('title', data.paid_to.value);
					if (data.date_time.value) params.set('date', data.date_time.value);

					goto(`/expenses/new?${params.toString()}`);
				} else {
					// For non-images (like PDFs), just redirect to new expense
					goto('/expenses/new');
				}
			}
		});

		return () => {
			listenerPromise.then(l => l.remove());
		};
	});
}
