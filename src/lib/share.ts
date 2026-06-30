import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { Capacitor } from '@capacitor/core';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';

export function useShareTarget() {
	onMount(() => {
		if (!Capacitor.isNativePlatform()) return;

		const listener = CapacitorShareTarget.addListener('shareReceived', async (event) => {
			if (event.files && event.files.length > 0) {
				const file = event.files[0];

				// Only process images for OCR
				if (file.mimeType.startsWith('image/')) {
					const data = await processReceipt(file.uri);
					// Redirect to /expenses/new with pre-filled data
					const params = new URLSearchParams({
						amount: data.amount,
						title: data.paid_to,
						date: data.date_time
					});
					window.location.href = `/expenses/new?${params.toString()}`;
				} else {
					// For PDFs or other files, just go to manual entry
					window.location.href = '/expenses/new';
				}
			}
		});

		return () => {
			listener.then((l) => l.remove());
		};
	});
}
