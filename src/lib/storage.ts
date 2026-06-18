import { Filesystem, Directory } from '@capacitor/filesystem';

/**
 * Converts a Blob to a Base64 string.
 */
export async function blobToBase64(blob: Blob): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onloadend = () => {
			const base64data = reader.result as string;
			// Remove the data:image/jpeg;base64, prefix
			resolve(base64data.split(',')[1]);
		};
		reader.onerror = reject;
		reader.readAsDataURL(blob);
	});
}

/**
 * Saves a receipt blob to local filesystem and returns the URI.
 */
export async function saveReceiptLocally(blob: Blob, fileName: string): Promise<string> {
	const base64Data = await blobToBase64(blob);
	const savedFile = await Filesystem.writeFile({
		path: fileName,
		data: base64Data,
		directory: Directory.Data
	});
	return savedFile.uri;
}

/**
 * Deletes a receipt from local filesystem.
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
