import { processReceipt } from '$lib/ocr';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { onMount } from 'svelte';
import { goto } from '$app/navigation';

export function useShareTarget() {
	onMount(() => {
		const listenerPromise = CapacitorShareTarget.addListener('shareReceived', async (event) => {
			const { files } = event;
			if (files && files.length > 0) {
				const file = files[0];
				// Only process images for OCR, PDFs will just redirect to manual entry
				if (file.mimeType.startsWith('image/')) {
					const data = await processReceipt(file.uri);
					const params = new URLSearchParams({
						amount: data.amount.value,
						title: data.paid_to.value,
						date: data.date_time.value
					});
					goto(`/expenses/new?${params.toString()}`);
				} else {
					goto('/expenses/new');
				}
			}
		});

		return () => {
			listenerPromise.then((l) => l.remove());
		};
	});
}
