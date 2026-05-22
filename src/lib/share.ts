import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { Capacitor } from '@capacitor/core';

export function useShareTarget() {
	onMount(() => {
		if (!Capacitor.isNativePlatform()) return;

		let listener: any;

		const setup = async () => {
			listener = await CapacitorShareTarget.addListener('shareReceived', async (data: any) => {
				console.log('Share received:', data);

				const file = data.files?.[0];
				const filePath = file?.path || file?.uri;

				if (filePath) {
					try {
						const ocrData = await processReceipt(filePath);

						// Redirect to /expenses/new with pre-filled data
						const params = new URLSearchParams();
						if (ocrData.amount.value) params.append('amount', ocrData.amount.value);
						if (ocrData.paid_to.value) params.append('title', ocrData.paid_to.value);
						if (ocrData.date_time.value) params.append('date', ocrData.date_time.value);

						window.location.href = `/expenses/new?${params.toString()}`;
					} catch (error) {
						console.error('Error processing shared file:', error);
					}
				}
			});
		};

		setup();

		return () => {
			if (listener) {
				listener.remove();
			}
		};
	});
}
