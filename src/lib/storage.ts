import { Filesystem, Directory } from '@capacitor/filesystem';

export async function saveReceiptLocally(blob: Blob, fileName: string): Promise<string> {
	const base64 = await blobToBase64(blob);
	const result = await Filesystem.writeFile({
		path: fileName,
		data: base64,
		directory: Directory.Data
	});
	return result.uri;
}

export async function deleteReceipt(uri: string): Promise<void> {
	await Filesystem.deleteFile({
		path: uri
	});
}

export function blobToBase64(blob: Blob): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onloadend = () => {
			const result = reader.result as string;
			// Remove the data:image/jpeg;base64, prefix
			const base64 = result.split(',')[1];
			resolve(base64);
		};
		reader.onerror = reject;
		reader.readAsDataURL(blob);
	});
}
