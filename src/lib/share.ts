import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';

export function useShareTarget() {
	onMount(() => {
		CapacitorShareTarget.addListener('shareReceived', async (data: any) => {
			if (data.files && data.files.length > 0) {
				const file = data.files[0];
				// On Android/iOS, file.url or file.path might be available
				const path = file.url || (file as any).path;
				if (path) {
					const ocrData = await processReceipt(path);
					window.location.href = `/expenses/new?amount=${ocrData.amount}&title=${encodeURIComponent(ocrData.paid_to)}&date=${ocrData.date_time}`;
				}
			}
		});

		// Fallback for custom calls
		(window as any).handleSharedFile = async (path: string) => {
			const ocrData = await processReceipt(path);
			window.location.href = `/expenses/new?amount=${ocrData.amount}&title=${encodeURIComponent(ocrData.paid_to)}&date=${ocrData.date_time}`;
		};
	});
}
