import { Filesystem, Directory } from '@capacitor/filesystem';

/**
 * Converts a Blob to a base64 string.
 */
async function blobToBase64(blob: Blob): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onloadend = () => {
			const base64data = reader.result as string;
			resolve(base64data.split(',')[1]); // Remove the data:image/jpeg;base64, prefix
		};
		reader.onerror = reject;
		reader.readAsDataURL(blob);
	});
}

/**
 * Saves a receipt blob locally and returns its URI.
 */
export async function saveReceiptLocally(blob: Blob, fileName: string): Promise<string> {
	const base64Data = await blobToBase64(blob);

	const result = await Filesystem.writeFile({
		path: fileName,
		data: base64Data,
		directory: Directory.Cache
	});

	return result.uri;
}

/**
 * Deletes a receipt from the local filesystem.
 */
export async function deleteReceipt(uri: string): Promise<void> {
	await Filesystem.deleteFile({
		path: uri
	});
}
