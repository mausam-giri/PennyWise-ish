import { Filesystem, Directory } from '@capacitor/filesystem';

export async function saveReceiptLocally(blob: Blob, fileName: string): Promise<string> {
	const reader = new FileReader();
	const base64Data = await new Promise<string>((resolve) => {
		reader.onloadend = () => resolve(reader.result as string);
		reader.readAsDataURL(blob);
	});

	const savedFile = await Filesystem.writeFile({
		path: fileName,
		data: base64Data,
		directory: Directory.Data
	});

	return savedFile.uri;
}

export async function deleteReceipt(uri: string): Promise<void> {
	try {
		await Filesystem.deleteFile({
			path: uri
		});
	} catch (error) {
		console.error('Error deleting receipt:', error);
	}
}
