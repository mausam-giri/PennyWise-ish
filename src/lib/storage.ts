import { Filesystem, Directory } from '@capacitor/filesystem';

/**
 * Saves a receipt blob locally on the mobile device.
 * @param blob The image blob
 * @param fileName The name of the file to save
 * @returns The local path to the saved file
 */
export async function saveReceiptLocally(blob: Blob, fileName: string): Promise<string> {
	const base64Data = await blobToBase64(blob);
	const savedFile = await Filesystem.writeFile({
		path: fileName,
		data: base64Data,
		directory: Directory.Data
	});

	return savedFile.uri;
}

/**
 * Converts a Blob to a Base64 string.
 */
function blobToBase64(blob: Blob): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onloadend = () => {
			const base64String = reader.result as string;
			// Remove the data:image/jpeg;base64, part
			resolve(base64String.split(',')[1]);
		};
		reader.onerror = reject;
		reader.readAsDataURL(blob);
	});
}

/**
 * Reads a file from the filesystem as a base64 string.
 */
export async function readFileAsBase64(path: string): Promise<string> {
    const file = await Filesystem.readFile({
        path
    });
    return file.data as string;
}
