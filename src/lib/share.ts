import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { goto } from '$app/navigation';

export function useShareTarget() {
	onMount(() => {
		const listener = CapacitorShareTarget.addListener('shareReceived', async (result) => {
			if (result.files && result.files.length > 0) {
				const file = result.files[0];
				// We expect an image or PDF (ML Kit handles images best)
				const data = await processReceipt(file.path);

				// Redirect to /expenses/new with pre-filled data
				const params = new URLSearchParams();
				if (data.amount) params.set('amount', data.amount);
				if (data.paid_to) params.set('title', data.paid_to);
				if (data.date_time) params.set('date', data.date_time);

				goto(`/expenses/new?${params.toString()}`);
			}
		});

		return () => {
			listener.remove();
		};
	});
}
