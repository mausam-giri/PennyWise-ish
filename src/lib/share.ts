import { processReceipt } from './ocr';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { goto } from '$app/navigation';

export async function useShareTarget() {
	CapacitorShareTarget.addListener('shareReceived', async (data: any) => {
		if (data.files && data.files.length > 0) {
			const file = data.files[0];
			// Check if it's an image
			if (file.mimeType.startsWith('image/')) {
				const result = await processReceipt(file.uri);
				// Redirect to /expenses/new with pre-filled data
				const params = new URLSearchParams({
					amount: result.amount.value,
					title: result.paid_to.value,
					date: result.date_time.value
				});
				goto(`/expenses/new?${params.toString()}`);
			} else {
				// For non-image files (like PDF), just go to new expense
				goto('/expenses/new');
			}
		}
	});
}
