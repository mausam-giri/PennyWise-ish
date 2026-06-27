import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { goto } from '$app/navigation';
import { Capacitor } from '@capacitor/core';

export function useShareTarget() {
	onMount(() => {
		if (!Capacitor.isNativePlatform()) {
			return;
		}

		const listenerPromise = CapacitorShareTarget.addListener('shareReceived', async (event) => {
			console.log('Share received:', event);

			if (event.files && event.files.length > 0) {
				const file = event.files[0];

				// Only process images for OCR
				if (file.mimeType.startsWith('image/')) {
					const data = await processReceipt(file.uri);

					const params = new URLSearchParams({
						amount: data.amount.value,
						title: data.paid_to.value,
						date: data.date_time.value
					});

					goto(`/expenses/new?${params.toString()}`);
				} else {
					// For PDFs or other files, just redirect to manual entry
					goto('/expenses/new');
				}
			}
		});

		return () => {
			listenerPromise.then(l => l.remove());
		};
	});
}
