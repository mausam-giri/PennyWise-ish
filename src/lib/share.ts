import { processReceipt } from '$lib/ocr';
import { onMount } from 'svelte';
import { CapacitorShareTarget } from '@capgo/capacitor-share-target';
import { goto } from '$app/navigation';
import { Filesystem } from '@capacitor/filesystem';

export function useShareTarget() {
	onMount(() => {
		let listener: any;

		const init = async () => {
			listener = await CapacitorShareTarget.addListener('shareReceived', async (event) => {
				if (event.files && event.files.length > 0) {
					const file = event.files[0];

					try {
						// OCR needs a path (uri).
						const data = await processReceipt(file.uri);

						// Redirect to /expenses/new with pre-filled data
						const params = new URLSearchParams({
							amount: data.amount,
							title: data.paid_to,
							date: data.date_time,
							last4: data.last4
						});

						goto(`/expenses/new?${params.toString()}`);

						// Secure cleanup: Delete the temporary file if it was copied to a accessible place
						// Or let the system handle it if it's in a cache directory.
						// For safety, we try to delete it if we have permissions and it's a file we should manage.
						if (file.uri.includes('cache') || file.uri.includes('tmp')) {
							await Filesystem.deleteFile({
								path: file.uri
							}).catch(() => {
								// Ignore errors if file is already gone or not accessible
							});
						}
					} catch (error) {
						console.error('Error processing shared file:', error);
					}
				}
			});
		};

		init();

		return () => {
			if (listener) {
				listener.then((h: any) => h.remove());
			}
		};
	});
}
