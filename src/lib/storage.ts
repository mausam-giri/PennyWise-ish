import { Filesystem, Directory } from '@capacitor/filesystem';

export async function saveReceiptLocally(data: string, fileName: string): Promise<string> {
	try {
		const result = await Filesystem.writeFile({
			path: `receipts/${fileName}`,
			data: data,
			directory: Directory.Data,
			recursive: true
		});
		return result.uri;
	} catch (error) {
		console.error('Error saving receipt locally:', error);
		throw error;
	}
}

export async function deleteReceipt(fileName: string): Promise<void> {
	try {
		await Filesystem.deleteFile({
			path: `receipts/${fileName}`,
			directory: Directory.Data
		});
	} catch (error) {
		console.error('Error deleting receipt:', error);
	}
}

export async function getReceiptUrl(fileName: string): Promise<string> {
	try {
		const result = await Filesystem.getUri({
			path: `receipts/${fileName}`,
			directory: Directory.Data
		});
		return result.uri;
	} catch (error) {
		console.error('Error getting receipt URI:', error);
		throw error;
	}
}
