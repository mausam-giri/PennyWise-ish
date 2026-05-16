import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { ShareTarget } from '@capgo/capacitor-share-target';
import { goto } from '$app/navigation';

export function useShareTarget() {
	onMount(() => {
		// Listen for shared files from other apps
		const listener = ShareTarget.addListener('receive', async (event) => {
			if (event.files && event.files.length > 0) {
				const file = event.files[0];

				// Process the receipt image/PDF via OCR
				// event.files[0].path contains the file URI
				try {
					const data = await processReceipt(file.path);

					// Pre-fill expense creation page
					const params = new URLSearchParams();
					if (data.amount) params.append('amount', data.amount);
					if (data.paid_to) params.append('title', data.paid_to);
					if (data.date_time) params.append('date', data.date_time);

					goto(`/expenses/new?${params.toString()}`);
				} catch (error) {
					console.error('Failed to process shared file:', error);
				}
			}
		});

		return () => {
			listener.remove();
		};
	});
}
