import { Filesystem, Directory } from '@capacitor/filesystem';

export async function saveReceiptLocally(base64Data: string, fileName: string): Promise<string> {
	const savedFile = await Filesystem.writeFile({
		path: `receipts/${fileName}`,
		data: base64Data,
		directory: Directory.Data,
		recursive: true
	});
	return savedFile.uri;
}

export async function deleteReceipt(path: string): Promise<void> {
	try {
		await Filesystem.deleteFile({
			path: path
		});
	} catch (e) {
		console.error('Error deleting receipt', e);
	}
}

export async function readReceiptAsBase64(path: string): Promise<string> {
	const contents = await Filesystem.readFile({
		path: path
	});
	return contents.data as string;
}

export function blobToBase64(blob: Blob): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onloadend = () => {
			const base64String = (reader.result as string).split(',')[1];
			resolve(base64String);
		};
		reader.onerror = reject;
		reader.readAsDataURL(blob);
	});
}
