import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { goto } from '$app/navigation';
import type { PluginListenerHandle } from '@capacitor/core';

export function useShareTarget() {
	onMount(() => {
		let listener: PluginListenerHandle;

		const initListener = async () => {
			listener = await CapacitorShareTarget.addListener('shareReceived', async (event) => {
				if (event.files && event.files.length > 0) {
					const file = event.files[0];
					// ML Kit OCR plugin generally supports images.
					// PDFs would require extra processing to images which is out of scope for "minimal" implementation
					// or a different plugin. We'll stick to images for now as per ML Kit limitations.
					if (file.mimeType.startsWith('image/')) {
						const data = await processReceipt(file.uri);

						const params = new URLSearchParams();
						if (data.amount.value) params.set('amount', data.amount.value);
						if (data.paid_to.value) params.set('title', data.paid_to.value);
						if (data.date_time.value) params.set('date', data.date_time.value);

						goto(`/expenses/new?${params.toString()}`);
					}
				}
			});
		};

		initListener();

		return () => {
			if (listener) listener.remove();
		};
	});
}
