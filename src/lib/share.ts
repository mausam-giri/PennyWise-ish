import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { goto } from '$app/navigation';
import { Capacitor } from '@capacitor/core';

export function useShareTarget() {
	onMount(() => {
		if (!Capacitor.isNativePlatform()) return;

		const listener = CapacitorShareTarget.addListener('shareReceived', async (event: any) => {
			if (event.files && event.files.length > 0) {
				const file = event.files[0];

				// Check if it's an image or PDF
				if (file.mimeType.startsWith('image/') || file.mimeType === 'application/pdf') {
					try {
						// On Android, we get a content URI or file path.
						// OCR plugin expect a path.
						const data = await processReceipt(file.uri);

						// Redirect to /expenses/new with pre-filled data
						const params = new URLSearchParams();
						if (data.amount) params.set('amount', data.amount);
						if (data.paid_to) params.set('title', data.paid_to);
						if (data.date_time) params.set('date', data.date_time);

						goto(`/expenses/new?${params.toString()}`);
					} catch (error) {
						console.error('Error processing shared file:', error);
						goto('/expenses/new');
					}
				}
			}
		});

		return () => {
			listener.then(l => l.remove());
		};
	});
}
