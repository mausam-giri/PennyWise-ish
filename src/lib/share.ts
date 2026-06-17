import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { goto } from '$app/navigation';

export function useShareTarget() {
	onMount(() => {
		const listenerPromise = CapacitorShareTarget.addListener('shareReceived', async (event: { files: any[] }) => {
			if (event.files && event.files.length > 0) {
				const file = event.files[0];

				// OCR only supports images. If PDF, we might need a different handler or just skip OCR.
				if (file.mimeType.startsWith('image/')) {
					const data = await processReceipt(file.uri);
					const params = new URLSearchParams({
						amount: data.amount.value,
						title: data.paid_to.value,
						date: data.date_time.value
					});
					goto(`/expenses/new?${params.toString()}`);
				} else {
					// Fallback for non-image files (e.g. PDF) - just go to new expense
					goto('/expenses/new');
				}
			}
		});

		return () => {
			listenerPromise.then(l => l.remove());
		};
	});
}
