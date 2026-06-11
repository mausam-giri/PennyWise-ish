import { processReceipt } from '$lib/ocr';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { onMount } from 'svelte';
import { goto } from '$app/navigation';

export function useShareTarget() {
	onMount(() => {
		const listenerPromise = CapacitorShareTarget.addListener('shareReceived', async (event) => {
			if (event.files && event.files.length > 0) {
				const file = event.files[0];

				// Case 1: Image - Process with OCR
				if (file.mimeType.startsWith('image/')) {
					const data = await processReceipt(file.uri);
					const params = new URLSearchParams();
					if (data.amount.value) params.set('amount', data.amount.value);
					if (data.paid_to.value) params.set('title', data.paid_to.value);
					if (data.date_time.value) params.set('date', data.date_time.value);

					goto(`/expenses/new?${params.toString()}`);
				}
				// Case 2: PDF - Bypass OCR and go to manual entry
				else if (file.mimeType === 'application/pdf') {
					goto('/expenses/new');
				}
			}
		});

		return () => {
			listenerPromise.then(l => l.remove());
		};
	});
}
