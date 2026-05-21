import { CapacitorPluginMlKitTextRecognition } from '@pantrist/capacitor-plugin-ml-kit-text-recognition';
import { Filesystem } from '@capacitor/filesystem';

export interface OCRResult {
	amount: string;
	date_time: string;
	paid_to: string;
	last4: string;
	confidence: number;
}

export async function processReceipt(imagePath: string): Promise<OCRResult> {
	try {
		// Read file as base64 for ML Kit
		const file = await Filesystem.readFile({
			path: imagePath
		});

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: file.data as string
		});

		const result = parseOCRText(text);

		// Secure cleanup: delete temporary shared file after processing
		// Only delete if it's in a temporary location (heuristic)
		if (imagePath.includes('cache') || imagePath.includes('tmp')) {
			try {
				await Filesystem.deleteFile({ path: imagePath });
			} catch (e) {
				console.error('Failed to cleanup temp file', e);
			}
		}

		return result;
	} catch (error) {
		console.error('OCR processing failed', error);
		return {
			amount: '',
			date_time: '',
			paid_to: '',
			last4: '',
			confidence: 0
		};
	}
}

export function parseOCRText(text: string): OCRResult {
	const result: OCRResult = {
		amount: '',
		date_time: '',
		paid_to: '',
		last4: '',
		confidence: 0
	};

	let scores = 0;
	let totalFields = 4;

	// Improved Regex for Indian Currency (₹ or INR followed by digits)
	const amountRegex = /(?:₹|INR|RS\.?|TOTAL[:\s]*|AMOUNT[:\s]*)\s*([\d,]+\.?\d*)/i;
	const amountMatch = text.match(amountRegex);
	if (amountMatch) {
		result.amount = amountMatch[1].replace(/,/g, '');
		scores++;
	}

	// Improved Regex for Date (DD-MM-YYYY, DD/MM/YY, etc.)
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/;
	const dateMatch = text.match(dateRegex);
	if (dateMatch) {
		result.date_time = dateMatch[1];
		scores++;
	}

	// Heuristics for "Paid to" or Merchant (UPI IDs, Merchant Names)
	const paidToRegex = /(?:PAID TO|MERCHANT|TO:?|VPA:?|UPI ID:?)\s*([A-Z0-9.@\s]+)/i;
	const paidToMatch = text.match(paidToRegex);
	if (paidToMatch) {
		result.paid_to = paidToMatch[1].trim().split('\n')[0];
		scores++;
	} else {
		// Fallback: try to find common UPI handles
		const upiHandleRegex = /([a-z0-9.]+@[a-z]+)/i;
		const upiMatch = text.match(upiHandleRegex);
		if (upiMatch) {
			result.paid_to = upiMatch[1];
			scores++;
		}
	}

	// Last 4 digits of card/account
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|ENDING IN)\s*(\d{4})/i;
	const last4Match = text.match(last4Regex);
	if (last4Match) {
		result.last4 = last4Match[1];
		scores++;
	}

	result.confidence = scores / totalFields;

	return result;
}
