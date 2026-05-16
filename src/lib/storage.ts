import { Filesystem, Directory } from '@capacitor/filesystem';

/**
 * Saves a receipt image locally to the device's data directory.
 * This keeps images private and hidden from the gallery.
 */
export async function saveReceiptLocally(blob: Blob, fileName: string): Promise<string> {
	// Convert blob to base64
	const base64Data = await blobToBase64(blob);

	const savedFile = await Filesystem.writeFile({
		path: `receipts/${fileName}`,
		data: base64Data,
		directory: Directory.Data,
		recursive: true
	});

	return savedFile.uri;
}

/**
 * Converts a Blob to a base64 string.
 */
function blobToBase64(blob: Blob): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onloadend = () => {
			const base64String = reader.result as string;
			// Remove the data:image/jpeg;base64, prefix
			resolve(base64String.split(',')[1]);
		};
		reader.onerror = reject;
		reader.readAsDataURL(blob);
	});
}

/**
 * Deletes a locally stored receipt.
 */
export async function deleteLocalReceipt(path: string): Promise<void> {
	await Filesystem.deleteFile({
		path
	});
}
