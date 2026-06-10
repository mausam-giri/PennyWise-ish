import { Filesystem, Directory } from '@capacitor/filesystem';

/**
 * Saves a blob (from camera or share target) to local filesystem
 * Returns the URI of the saved file
 */
export async function saveReceiptLocally(blob: Blob, fileName: string): Promise<string> {
	const base64Data = await blobToBase64(blob);

	const result = await Filesystem.writeFile({
		path: fileName,
		data: base64Data,
		directory: Directory.Data
	});

	return result.uri;
}

/**
 * Deletes a receipt from local filesystem
 */
export async function deleteReceipt(uri: string) {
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
			// Remove the prefix (e.g., "data:image/jpeg;base64,")
			resolve(base64String.split(',')[1]);
		};
		reader.onerror = reject;
		reader.readAsDataURL(blob);
	});
}
