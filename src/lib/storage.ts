import { Filesystem, Directory } from '@capacitor/filesystem';

export async function saveReceiptLocally(blob: Blob, fileName?: string): Promise<string> {
	const name = fileName || `receipt_${Date.now()}.jpg`;

	// Convert blob to base64
	const base64Data = await blobToBase64(blob);

	const result = await Filesystem.writeFile({
		path: name,
		data: base64Data,
		directory: Directory.Data
	});

	return result.uri;
}

export async function deleteReceipt(path: string) {
	try {
		await Filesystem.deleteFile({
			path: path
		});
	} catch (e) {
		console.warn('Failed to delete receipt file:', e);
	}
}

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
