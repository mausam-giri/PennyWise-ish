import { Filesystem, Directory } from '@capacitor/filesystem';

/**
 * Saves a blob to the local filesystem and returns the URI.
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
 * Deletes a receipt from the local filesystem.
 */
export async function deleteReceipt(uri: string): Promise<void> {
	await Filesystem.deleteFile({
		path: uri
	});
}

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
