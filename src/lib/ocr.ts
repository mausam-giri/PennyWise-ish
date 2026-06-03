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
		// Read file as base64 for OCR
		const file = await Filesystem.readFile({
			path: uri
		});

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: file.data as string
		});

		const parsed = parseOCRText(text);

		// Secure cleanup: delete temporary receipt after processing
		await deleteReceipt(uri);

		return parsed;
	} catch (error) {
		console.error('OCR Processing Error:', error);
		// Still try to delete even if it fails
		try { await deleteReceipt(uri); } catch (e) {}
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

	// Amount extraction (Indian UPI/Bank format)
	const amountRegex = /(?:DEBITED|PAID|AMT|RS\.?|INR|₹)\s*(?:RS\.?|INR|₹)?\s*([\d,]+\.?\d*)/gi;
	let match;
	while ((match = amountRegex.exec(text)) !== null) {
		const val = match[1].replace(/,/g, '');
		if (val && parseFloat(val) > 0) {
			result.amount = { value: val, confidence: 0.9 };
			break;
		}
	}

	// Date extraction (DD-MM-YYYY, DD/MM/YY, DD MMM YYYY)
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})|(\d{1,2}\s+(?:JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\s+\d{2,4})/gi;
	const dateMatch = dateRegex.exec(text);
	if (dateMatch) {
		result.date_time = { value: dateMatch[0], confidence: 0.85 };
	}

	// Paid To / Merchant / VPA
	// Refined keywords and capture group to avoid generic "BILL"
	const paidToRegex = /(?:PAID TO|TO:?|MERCHANT|VPA:?|PAYEE)\s+([A-Z0-9.@][A-Z0-9\s.@]*)/i;
	const paidToMatch = text.match(paidToRegex);
	if (paidToMatch) {
		result.paid_to = { value: paidToMatch[1].trim().split('\n')[0], confidence: 0.75 };
	}

	// Last 4 digits (Account or Card)
	const last4Regex = /(?:A\/C|ACC|CARD|XX)\s*(?:\*+|X+)?(\d{4})/gi;
	const last4Match = last4Regex.exec(text);
	if (last4Match) {
		result.last4 = { value: last4Match[1], confidence: 0.95 };
	}

	return result;
}
