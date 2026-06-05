import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { goto } from '$app/navigation';

export function useShareTarget() {
	onMount(() => {
		const listenerPromise = CapacitorShareTarget.addListener('shareReceived', async (event) => {
			if (event.files && event.files.length > 0) {
				const file = event.files[0];

				// Handle images and PDFs
				if (file.mimeType.startsWith('image/')) {
					try {
						const data = await processReceipt(file.uri);
						const params = new URLSearchParams({
							amount: data.amount.value,
							title: data.paid_to.value,
							date: data.date_time.value
						});
						goto(`/expenses/new?${params.toString()}`);
					} catch (error) {
						console.error('OCR failed:', error);
						goto('/expenses/new');
					}
				} else if (file.mimeType === 'application/pdf') {
					// PDF is received but not processed by OCR in this MVP
					// Redirect to manual entry
					goto('/expenses/new');
				} else {
					goto('/expenses/new');
				}
			}
		});

		return () => {
			listenerPromise.then(l => l.remove());
		};
	});
}
