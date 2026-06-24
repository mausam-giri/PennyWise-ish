import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';

export function useShareTarget() {
	onMount(() => {
		const handleShare = async (event: { files: { uri: string; mimeType: string; name: string }[] }) => {
			if (event.files && event.files.length > 0) {
				const file = event.files[0];

				// Only process images for OCR
				if (file.mimeType.startsWith('image/')) {
					const data = await processReceipt(file.uri);

					const params = new URLSearchParams();
					if (data.amount.value) params.set('amount', data.amount.value);
					if (data.paid_to.value) params.set('title', data.paid_to.value);
					if (data.date_time.value) params.set('date', data.date_time.value);

					window.location.href = `/expenses/new?${params.toString()}`;
				} else {
					// Fallback for PDFs or other files - redirect to manual entry
					window.location.href = '/expenses/new';
				}
			}
		};

		const listenerPromise = CapacitorShareTarget.addListener('shareReceived', handleShare);

		return () => {
			listenerPromise.then(l => l.remove());
		};
	});
}
