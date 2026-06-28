import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { Capacitor } from '@capacitor/core';
import { goto } from '$app/navigation';

export function useShareTarget() {
	onMount(() => {
		if (!Capacitor.isNativePlatform()) return;

		const listener = CapacitorShareTarget.addListener('shareReceived', async (event) => {
			if (event.files && event.files.length > 0) {
				const file = event.files[0];

				// Handle images and PDFs
				if (file.mimeType.startsWith('image/')) {
					const data = await processReceipt(file.uri);
					const params = new URLSearchParams({
						amount: data.amount.value,
						title: data.paid_to.value,
						date: data.date_time.value,
						last4: data.last4.value
					});
					goto(`/expenses/new?${params.toString()}`);
				} else if (file.mimeType === 'application/pdf') {
					// OCR for PDF is typically harder on-device with basic ML Kit,
					// so we'll just redirect to manual entry for now.
					goto('/expenses/new');
				}
			}
		});

		return () => {
			listener.then(l => l.remove());
		};
	});
}
