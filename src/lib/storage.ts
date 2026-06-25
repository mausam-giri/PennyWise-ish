import { Filesystem, Directory } from '@capacitor/filesystem';

export async function saveReceiptLocally(blob: Blob, fileName: string): Promise<string> {
	const base64Data = await blobToBase64(blob);
	const savedFile = await Filesystem.writeFile({
		path: `receipts/${fileName}`,
		data: base64Data,
		directory: Directory.Data,
		recursive: true
	});
	return savedFile.uri;
}

export async function readReceiptAsBase64(path: string): Promise<string> {
	const result = await Filesystem.readFile({
		path,
	});
	return result.data as string;
}

export async function deleteReceipt(path: string): Promise<void> {
	await Filesystem.deleteFile({
		path
	});
}

export function blobToBase64(blob: Blob): Promise<string> {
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
