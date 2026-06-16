import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';

export function useShareTarget() {
	onMount(() => {
		const listener = CapacitorShareTarget.addListener('shareReceived', async (event) => {
			if (event.files && event.files.length > 0) {
				const file = event.files[0];

				// We only process images for now as per requirements
				if (file.mimeType.startsWith('image/')) {
					const data = await processReceipt(file.uri);

					// Redirect to /expenses/new with pre-filled data
					const params = new URLSearchParams({
						amount: data.amount.value,
						title: data.paid_to.value,
						date: data.date_time.value,
						last4: data.last4.value
					});

					window.location.href = `/expenses/new?${params.toString()}`;
				} else {
					// For PDFs or other files, just go to new expense page
					window.location.href = `/expenses/new`;
				}
			}
		});

		return () => {
			listener.then(l => l.remove());
		};
	});
}
