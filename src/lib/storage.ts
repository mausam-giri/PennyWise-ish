import { Filesystem, Directory } from '@capacitor/filesystem';

/**
 * Saves a receipt image (as a Blob) to the local filesystem.
 * Returns the URI of the saved file.
 */
export async function saveReceiptLocally(blob: Blob, fileName: string): Promise<string> {
	const reader = new FileReader();
	const base64Promise = new Promise<string>((resolve, reject) => {
		reader.onload = () => resolve(reader.result as string);
		reader.onerror = reject;
		reader.readAsDataURL(blob);
	});

	const base64Data = (await base64Promise).split(',')[1];

	const savedFile = await Filesystem.writeFile({
		path: fileName,
		data: base64Data,
		directory: Directory.Data
	});

	return savedFile.uri;
}

/**
 * Deletes a receipt file from the local filesystem.
 */
export async function deleteReceipt(uri: string): Promise<void> {
	await Filesystem.deleteFile({
		path: uri
	});
}
