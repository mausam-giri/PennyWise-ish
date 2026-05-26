import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { Filesystem, Directory } from '@capacitor/filesystem';

export function useShareTarget() {
	onMount(() => {
		let listenerPromise = CapacitorShareTarget.addListener('shareReceived', async (event: any) => {
			console.log('Share received:', event);

			if (event.files && event.files.length > 0) {
				const file = event.files[0];
				// Handle images and PDFs
				if (file.mimeType.startsWith('image/') || file.mimeType === 'application/pdf') {
					try {
						// The plugin provides a uri.
						const data = await processReceipt(file.uri);

						// Redirect to /expenses/new with pre-filled data
						const params = new URLSearchParams();
						if (data.amount.value) params.set('amount', data.amount.value);
						if (data.paid_to.value) params.set('title', data.paid_to.value);
						if (data.date_time.value) params.set('date', data.date_time.value);

						window.location.href = `/expenses/new?${params.toString()}`;
					} catch (error) {
						console.error('Error processing shared file:', error);
					}
				}
			}
		});

		return () => {
			listenerPromise.then((listener) => listener.remove());
		};
	});
}
