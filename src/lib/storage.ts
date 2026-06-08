import { Filesystem, Directory } from '@capacitor/filesystem';

export async function saveReceiptLocally(blob: Blob, fileName: string): Promise<string> {
	const base64Data = await blobToBase64(blob);
	const result = await Filesystem.writeFile({
		path: fileName,
		data: base64Data,
		directory: Directory.Data
	});
	return result.uri;
}

export async function deleteReceipt(uri: string) {
	try {
		await Filesystem.deleteFile({
			path: uri
		});
	} catch (e) {
		console.error('Error deleting file', e);
	}
}

async function blobToBase64(blob: Blob): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onloadend = () => resolve(reader.result as string);
		reader.onerror = reject;
		reader.readAsDataURL(blob);
	});
}
