import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { goto } from '$app/navigation';

export function useShareTarget() {
	onMount(() => {
		CapacitorShareTarget.addListener('shareReceived', async (event) => {
			if (event.files && event.files.length > 0) {
				const path = event.files[0].uri;
				try {
					const data = await processReceipt(path);
					// Redirect to /expenses/new with pre-filled data
					goto(`/expenses/new?amount=${data.amount.value}&title=${encodeURIComponent(data.paid_to.value)}&date=${data.date_time.value}`);
				} catch (e) {
					console.error('OCR failed for shared file', e);
					goto('/expenses/new');
				}
			}
		});

		// Manual hook for native side (legacy support)
		(window as any).handleSharedFile = async (path: string) => {
			try {
				const data = await processReceipt(path);
				goto(`/expenses/new?amount=${data.amount.value}&title=${encodeURIComponent(data.paid_to.value)}&date=${data.date_time.value}`);
			} catch (e) {
				console.error('OCR failed for shared file', e);
				goto('/expenses/new');
			}
		};
	});
}
