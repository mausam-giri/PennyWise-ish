import { Filesystem, Directory } from '@capacitor/filesystem';

/**
 * Saves a receipt blob locally using Capacitor Filesystem.
 * Returns the URI of the saved file.
 */
export async function saveReceiptLocally(blob: Blob, fileName: string): Promise<string> {
	const base64Data = await blobToBase64(blob);

	const result = await Filesystem.writeFile({
		path: `receipts/${fileName}`,
		data: base64Data,
		directory: Directory.Data,
		recursive: true
	});

	return result.uri;
}

/**
 * Deletes a receipt file from local storage.
 */
export async function deleteReceipt(uri: string): Promise<void> {
	// uri might be a full path or just a relative path depending on how it's stored.
	// If it's a full URI, we might need to extract the path.
	// For simplicity, we assume we can delete by URI if supported, or we extract path.

	try {
		await Filesystem.deleteFile({
			path: uri
		});
	} catch (e) {
		console.error('Error deleting receipt:', e);
	}
}

/**
 * Helper to convert Blob to Base64 string
 */
function blobToBase64(blob: Blob): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onloadend = () => {
			const base64String = reader.result as string;
			// Remove data:image/jpeg;base64, prefix
			resolve(base64String.split(',')[1]);
		};
		reader.onerror = reject;
		reader.readAsDataURL(blob);
	});
}
