import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { goto } from '$app/navigation';
import type { PluginListenerHandle } from '@capacitor/core';

export function useShareTarget() {
	onMount(() => {
		let listenerPromise: Promise<PluginListenerHandle>;

		// Handle incoming shares
		listenerPromise = CapacitorShareTarget.addListener('shareReceived', async (event: any) => {
			if (event.files && event.files.length > 0) {
				const file = event.files[0];
				if (file.mimeType.startsWith('image/')) {
					const data = await processReceipt(file.uri);
					goto(`/expenses/new?amount=${data.amount.value}&title=${data.paid_to.value}&date=${data.date_time.value}`);
				} else if (file.mimeType === 'application/pdf') {
					goto('/expenses/new');
				}
			}
		});

		return () => {
			if (listenerPromise) {
				listenerPromise.then(l => l.remove());
			}
		};
	});
}
