import { Filesystem, Directory } from '@capacitor/filesystem';

export async function saveReceiptLocally(blob: Blob, fileName: string): Promise<string> {
	const reader = new FileReader();
	const base64Promise = new Promise<string>((resolve) => {
		reader.onloadend = () => {
			const base64data = reader.result as string;
			// Remove the data:image/jpeg;base64, prefix
			resolve(base64data.split(',')[1]);
		};
	});
	reader.readAsDataURL(blob);
	const base64Data = await base64Promise;

	await Filesystem.writeFile({
		path: `receipts/${fileName}`,
		data: base64Data,
		directory: Directory.Data,
		recursive: true
	});

	const result = await Filesystem.getUri({
		path: `receipts/${fileName}`,
		directory: Directory.Data
	});

	return result.uri;
}

export async function deleteReceipt(uri: string): Promise<void> {
	try {
		await Filesystem.deleteFile({
			path: uri
		});
	} catch (e) {
		console.error('Failed to delete receipt:', e);
	}
}
