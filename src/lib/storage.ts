import { Filesystem, Directory } from '@capacitor/filesystem';

export async function saveReceiptLocally(blob: Blob, fileName: string): Promise<string> {
	const reader = new FileReader();
	const base64Data = await new Promise<string>((resolve, reject) => {
		reader.onload = () => resolve(reader.result as string);
		reader.onerror = reject;
		reader.readAsDataURL(blob);
	});

	const savedFile = await Filesystem.writeFile({
		path: fileName,
		data: base64Data,
		directory: Directory.Data
	});

	return savedFile.uri;
}

export async function deleteReceiptLocally(uri: string) {
	try {
		await Filesystem.deleteFile({
			path: uri
		});
	} catch (e) {
		console.error('Error deleting file', e);
	}
}
