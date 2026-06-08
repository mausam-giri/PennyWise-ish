import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';

export function useShareTarget() {
	onMount(() => {
		const listener = CapacitorShareTarget.addListener('shareReceived', async (data: any) => {
			const files = data.files || [];
			if (files.length > 0) {
				const file = files[0];
				if (file.mimeType.startsWith('image/')) {
					// Extract data using OCR
					const ocrData = await processReceipt(file.uri);
					const params = new URLSearchParams({
						amount: ocrData.amount.value,
						title: ocrData.paid_to.value,
						date: ocrData.date_time.value
					});
					window.location.href = `/expenses/new?${params.toString()}`;
				} else if (file.mimeType === 'application/pdf') {
					// Redirect to manual entry for PDF
					window.location.href = `/expenses/new`;
				}
			}
		});

		return () => {
			// Cleanup listener on unmount
			listener.then((l) => l.remove());
		};
	});
}
