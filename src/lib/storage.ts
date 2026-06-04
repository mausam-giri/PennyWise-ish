import { Filesystem, Directory } from '@capacitor/filesystem';

export async function saveReceiptLocally(blob: Blob, fileName: string): Promise<string> {
	const reader = new FileReader();
	const base64Promise = new Promise<string>((resolve, reject) => {
		reader.onload = () => {
			const result = reader.result as string;
			// Remove the data:image/jpeg;base64, prefix
			const base64 = result.split(',')[1];
			resolve(base64);
		};
		reader.onerror = reject;
	});

	reader.readAsDataURL(blob);
	const base64Data = await base64Promise;

	const savedFile = await Filesystem.writeFile({
		path: `receipts/${fileName}`,
		data: base64Data,
		directory: Directory.Data,
		recursive: true
	});

	return savedFile.uri;
}

export async function deleteReceipt(uri: string): Promise<void> {
	await Filesystem.deleteFile({
		path: uri
	});
}

export async function readReceiptAsBase64(uri: string): Promise<string> {
    const result = await Filesystem.readFile({
        path: uri
    });
    return result.data as string;
}
