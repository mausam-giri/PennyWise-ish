import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { Capacitor } from '@capacitor/core';
import { goto } from '$app/navigation';

export function useShareTarget() {
	onMount(() => {
		if (!Capacitor.isNativePlatform()) return;

		const listener = CapacitorShareTarget.addListener('shareReceived', async (event) => {
			if (event.files && event.files.length > 0) {
				const file = event.files[0];

				// Check if it's an image or PDF
				if (file.mimeType.startsWith('image/')) {
					// Trigger OCR for images
					const result = await processReceipt(file.uri);
					const params = new URLSearchParams({
						amount: result.amount,
						title: result.paid_to,
						date: result.date_time
					});
					goto(`/expenses/new?${params.toString()}`);
				} else if (file.mimeType === 'application/pdf') {
					// Redirect to manual entry for PDF
					goto('/expenses/new');
				}
			}
		});

		return () => {
			listener.then(l => l.remove());
		};
	});
}
