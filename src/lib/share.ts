import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { processReceipt } from './ocr';
import { onMount } from 'svelte';
import { goto } from '$app/navigation';

export function useShareTarget() {
	let listener: any;

	onMount(() => {
		async function setupListener() {
			listener = await CapacitorShareTarget.addListener('shareReceived', async (event: any) => {
				const { files } = event;
				if (files && files.length > 0) {
					const file = files[0];
					const isImage = file.mimeType.startsWith('image/');
					const isPdf = file.mimeType === 'application/pdf';

					if (isImage) {
						// Process image with OCR
						const data = await processReceipt(file.uri);
						const params = new URLSearchParams({
							amount: data.amount.value,
							title: data.paid_to.value,
							date: data.date_time.value,
							last4: data.last4.value
						});
						goto(`/expenses/new?${params.toString()}`);
					} else if (isPdf) {
						// Bypassing OCR for PDF as ML Kit handles images
						// Redirect to manual entry but maybe pass the file path if supported later
						goto(`/expenses/new`);
					}
				}
			});
		}

		setupListener();

		return () => {
			if (listener) {
				listener.remove();
			}
		};
	});
}
