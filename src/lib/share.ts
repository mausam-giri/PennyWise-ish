import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { goto } from '$app/navigation';

export function useShareTarget() {
	onMount(() => {
		const listener = CapacitorShareTarget.addListener('shareReceived', async (event) => {
			if (!event.files || event.files.length === 0) return;

			const file = event.files[0];

			if (file.mimeType.startsWith('image/')) {
				try {
					const data = await processReceipt(file.uri);
					// Redirect to /expenses/new with pre-filled data
					const params = new URLSearchParams({
						amount: data.amount.value,
						title: data.paid_to.value,
						date: data.date_time.value,
						last4: data.last4.value
					});
					goto(`/expenses/new?${params.toString()}`);
				} catch (error) {
					console.error('OCR processing failed', error);
					goto('/expenses/new');
				}
			} else if (file.mimeType === 'application/pdf') {
				// PDFs bypass OCR and go to manual entry
				goto('/expenses/new');
			}
		});

		return () => {
			listener.then(l => l.remove());
		};
	});
}
