import { CapacitorPluginMlKitTextRecognition } from '@pantrist/capacitor-plugin-ml-kit-text-recognition';
import { Filesystem } from '@capacitor/filesystem';
import { deleteReceipt } from './storage';

export interface OCRField<T> {
	value: T;
	confidence: number;
}

export interface OCRResult {
	amount: OCRField<string>;
	date_time: OCRField<string>;
	paid_to: OCRField<string>;
	last4: OCRField<string>;
}

export async function processReceipt(imageUri: string): Promise<OCRResult> {
	try {
		// Read file as base64 for the OCR plugin
		const file = await Filesystem.readFile({
			path: imageUri
		});

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: file.data as string
		});

		const result = parseOCRText(text);

		// Secure cleanup of the temporary file
		await deleteReceipt(imageUri);

		return result;
	} catch (error) {
		console.error('OCR Processing error:', error);
		// Try to cleanup even on error
		await deleteReceipt(imageUri).catch(() => {});
		throw error;
	}
}

export function parseOCRText(text: string): OCRResult {
	const result: OCRResult = {
		amount: { value: '', confidence: 0 },
		date_time: { value: '', confidence: 0 },
		paid_to: { value: '', confidence: 0 },
		last4: { value: '', confidence: 0 }
	};

	// Improved Regex for Indian Currency (₹, INR, RS., RS followed by digits)
	const amountRegex = /(?:₹|INR|RS\.?|RE)\s*([\d,]+\.?\d*)/i;
	const amountMatch = text.match(amountRegex);
	if (amountMatch) {
		result.amount = {
			value: amountMatch[1].replace(/,/g, ''),
			confidence: 0.9 // High confidence if pattern matches
		};
	}

	// Broad Regex for Date
	const dateRegex = /(\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4})/;
	const dateMatch = text.match(dateRegex);
	if (dateMatch) {
		result.date_time = {
			value: dateMatch[1],
			confidence: 0.85
		};
	}

	// Heuristics for "Paid to" or Merchant
	const paidToRegex = /(?:PAID TO|MERCHANT|TO:?|PAY TO)\s*([A-Z0-9\s.@][A-Z0-9\s.@]*)/i;
	const paidToMatch = text.match(paidToRegex);
	if (paidToMatch) {
		result.paid_to = {
			value: paidToMatch[1].split('\n')[0].trim(),
			confidence: 0.75
		};
	}

	// Last 4 digits of card/account
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|ACCOUNT)\s*(\d{4})/i;
	const last4Match = text.match(last4Regex);
	if (last4Match) {
		result.last4 = {
			value: last4Match[1],
			confidence: 0.95
		};
	}

	return result;
}
