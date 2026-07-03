import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { Capacitor } from '@capacitor/core';
import { goto } from '$app/navigation';

export function useShareTarget() {
	onMount(() => {
		if (!Capacitor.isNativePlatform()) return;

		const listenerPromise = CapacitorShareTarget.addListener('shareReceived', async (event) => {
			if (event.files && event.files.length > 0) {
				const file = event.files[0];

				// OCR only processes images. PDFs are handled manually.
				if (file.mimeType.startsWith('image/')) {
					const data = await processReceipt(file.uri);
					const params = new URLSearchParams({
						amount: data.amount,
						title: data.paid_to,
						date: data.date_time
					});
					goto(`/expenses/new?${params.toString()}`);
				} else if (file.mimeType === 'application/pdf') {
					goto('/expenses/new');
				}
			}
		});

		return () => {
			listenerPromise.then((l) => l.remove());
		};
	});
}
