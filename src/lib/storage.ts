import { Filesystem, Directory } from '@capacitor/filesystem';

/**
 * Saves a Blob to the local filesystem for temporary use (like OCR processing).
 * Returns the URI of the saved file.
 */
export async function saveReceiptLocally(blob: Blob, fileName: string): Promise<string> {
	const base64Data = await blobToBase64(blob);
	const savedFile = await Filesystem.writeFile({
		path: fileName,
		data: base64Data,
		directory: Directory.Cache
	});
	return savedFile.uri;
}

/**
 * Deletes a file from the local filesystem.
 */
export async function deleteReceipt(uri: string): Promise<void> {
	await Filesystem.deleteFile({
		path: uri
	});
}

/**
 * Helper to convert Blob to Base64 string.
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
