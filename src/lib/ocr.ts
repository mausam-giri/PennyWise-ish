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

export async function processReceipt(uri: string): Promise<OCRResult> {
	try {
		const file = await Filesystem.readFile({
			path: uri
		});

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: file.data as string
		});

		const parsed = parseOCRText(text);

		// Secure cleanup
		await deleteReceipt(uri);

		return parsed;
	} catch (error) {
		console.error('OCR Processing failed', error);
		// Return empty results on failure
		return {
			amount: { value: '', confidence: 0 },
			date_time: { value: '', confidence: 0 },
			paid_to: { value: '', confidence: 0 },
			last4: { value: '', confidence: 0 }
		};
	}
}

export function parseOCRText(text: string): OCRResult {
	const result: OCRResult = {
		amount: { value: '', confidence: 0 },
		date_time: { value: '', confidence: 0 },
		paid_to: { value: '', confidence: 0 },
		last4: { value: '', confidence: 0 }
	};

	const lines = text.split('\n');

	// 1. Amount Extraction (₹, INR, RS, etc.)
	// Look for common Indian payment keywords
	const amountRegex = /(?:₹|INR|RS\.?|PAID|DEBITED)\s*([\d,]+\.?\d*)/i;
	const amountMatch = text.match(amountRegex);
	if (amountMatch) {
		result.amount.value = amountMatch[1].replace(/,/g, '');
		result.amount.confidence = 0.9;
	}

	// 2. Date Extraction
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/;
	const dateMatch = text.match(dateRegex);
	if (dateMatch) {
		result.date_time.value = dateMatch[1];
		result.date_time.confidence = 0.85;
	}

	// 3. Paid To (Merchant/Recipient)
	// Often follows "To", "Paid to", "Transfer to", or is a VPA (UPI ID)
	const paidToRegex = /(?:PAID TO|TO:?|TRANSFER TO|SENT TO)\s*([A-Z0-9.@][A-Z0-9\s.@]*)/i;
	const paidToMatch = text.match(paidToRegex);
	if (paidToMatch) {
		let name = paidToMatch[1].trim();
		// Clean up common noise
		name = name.split('\n')[0].trim();
		if (name.length > 2) {
			result.paid_to.value = name;
			result.paid_to.confidence = 0.8;
		}
	}

	// 4. Last 4 Digits
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|REF)\s*(\d{4})/i;
	const last4Match = text.match(last4Regex);
	if (last4Match) {
		result.last4.value = last4Match[1];
		result.last4.confidence = 0.9;
	}

	// Heuristics for UPI IDs if paid_to is empty
	if (!result.paid_to.value) {
		const upiRegex = /([a-zA-Z0-9.\-_]+@[a-zA-Z0-9.\-_]+)/;
		const upiMatch = text.match(upiRegex);
		if (upiMatch) {
			result.paid_to.value = upiMatch[1];
			result.paid_to.confidence = 0.75;
		}
	}

	return result;
}
