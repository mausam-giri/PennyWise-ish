import { Filesystem, Directory } from '@capacitor/filesystem';

export async function saveReceiptLocally(data: string, fileName: string): Promise<string> {
	const savedFile = await Filesystem.writeFile({
		path: fileName,
		data: data,
		directory: Directory.Data
	});
	return savedFile.uri;
}

export async function deleteReceipt(uri: string): Promise<void> {
	await Filesystem.deleteFile({
		path: uri
	});
}

export async function readFileAsBase64(path: string): Promise<string> {
	const contents = await Filesystem.readFile({
		path: path
	});
	return contents.data as string;
}
