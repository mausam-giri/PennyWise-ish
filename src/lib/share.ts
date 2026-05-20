import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { Filesystem } from '@capacitor/filesystem';
import { goto } from '$app/navigation';

export function useShareTarget() {
	onMount(() => {
		const handleShare = async (event: any) => {
			const { files } = event;
			if (files && files.length > 0) {
				const sharedFile = files[0];
				// sharedFile.path is the native path
				const data = await processReceipt(sharedFile.path);

				// Cleanup if necessary (optional, depends on if OS cleans temp files)
				// try { await Filesystem.deleteFile({ path: sharedFile.path }); } catch (e) {}

				// Redirect to /expenses/new with pre-filled data
				const params = new URLSearchParams({
					amount: data.amount,
					title: data.paid_to,
					date: data.date_time,
					last4: data.last4
				});
				goto(`/expenses/new?${params.toString()}`);
			}
		};

		(CapacitorShareTarget as any).addListener('shareReceived', handleShare);

		// Check if app was started via share intent
		if ((CapacitorShareTarget as any).getInitialShare) {
			(CapacitorShareTarget as any).getInitialShare().then((event: any) => {
				if (event && event.files && event.files.length > 0) {
					handleShare(event);
				}
			});
		}

		return () => {
			CapacitorShareTarget.removeAllListeners();
		};
	});
}
