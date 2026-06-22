import { Filesystem, Directory } from '@capacitor/filesystem';

/**
 * Converts a Blob to a Base64 string.
 */
export async function blobToBase64(blob: Blob): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onloadend = () => resolve(reader.result as string);
		reader.onerror = reject;
		reader.readAsDataURL(blob);
	});
}

/**
 * Saves a receipt image locally using Capacitor Filesystem.
 * Returns the URI of the saved file.
 */
export async function saveReceiptLocally(blob: Blob, fileName: string): Promise<string> {
	const base64Data = await blobToBase64(blob);
	const base64String = base64Data.split(',')[1];

	const savedFile = await Filesystem.writeFile({
		path: `receipts/${fileName}`,
		data: base64String,
		directory: Directory.Data,
		recursive: true
	});

	return savedFile.uri;
}

/**
 * Deletes a receipt from local storage.
 */
export async function deleteReceipt(uri: string): Promise<void> {
	try {
		await Filesystem.deleteFile({
			path: uri
		});
	} catch (error) {
		console.error('Error deleting receipt:', error);
	}
}
