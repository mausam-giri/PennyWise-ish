import { CapacitorShareTarget, type ShareReceivedEvent } from '@capgo/capacitor-share-target';
import { processReceipt } from '$lib/ocr';
import { readFileAsBase64 } from '$lib/storage';
import { goto } from '$app/navigation';
import { Capacitor } from '@capacitor/core';

export async function initShareTarget() {
	if (!Capacitor.isNativePlatform()) return;

	try {
		// Listen for the shareReceived event
		CapacitorShareTarget.addListener('shareReceived', async (event: ShareReceivedEvent) => {
			console.log('Share received:', event);

			if (event.files && event.files.length > 0) {
				const file = event.files[0];

				// Read the file as base64 for OCR
				try {
					const base64Data = await readFileAsBase64(file.uri);
					const ocrData = await processReceipt(base64Data);

					// Pre-fill "Add Expense" page
					const params = new URLSearchParams();
					if (ocrData.amount) params.set('amount', ocrData.amount);
					if (ocrData.paid_to) params.set('title', ocrData.paid_to);
					if (ocrData.date_time) params.set('date', ocrData.date_time);
                    params.set('receiptPath', file.uri);

					goto(`/expenses/new?${params.toString()}`);
				} catch (err) {
					console.error('Error processing shared file:', err);
				}
			}
		});

		console.log('Share target listener initialized');
	} catch (error) {
		console.error('Failed to initialize share target:', error);
	}
}
