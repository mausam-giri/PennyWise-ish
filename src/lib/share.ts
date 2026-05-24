import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { saveReceiptLocally } from './storage';

export function useShareTarget() {
	onMount(() => {
		const handleShare = async (event: { value: string | string[] }) => {
			try {
				const files = Array.isArray(event.value) ? event.value : [event.value];
				if (files.length > 0) {
					// In a real share, files[0] might be a path or a base64
					// CapacitorShareTarget typically returns a path or base64 depending on the OS/plugin config
					// For this implementation, we assume it's a file path accessible via Filesystem
					const path = files[0];
					const data = await processReceipt(path);

					// Redirect to /expenses/new with pre-filled data
					const params = new URLSearchParams({
						amount: data.amount.value,
						title: data.paid_to.value,
						date: data.date_time.value
					});
					window.location.href = `/expenses/new?${params.toString()}`;
				}
			} catch (error) {
				console.error('Error handling shared file:', error);
			}
		};

		const listener = (CapacitorShareTarget as any).addListener('shareReceived', handleShare);

		return () => {
			listener.remove();
		};
	});
}
