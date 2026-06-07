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
		const result = await Filesystem.readFile({
			path: imageUri
		});

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: result.data as string
		});
		return parseOCRText(text);
	} finally {
		// Secure cleanup of temp file
		await deleteReceipt(imageUri);
	}
}

export function parseOCRText(text: string): OCRResult {
	const result: OCRResult = {
		amount: { value: '', confidence: 0 },
		date_time: { value: '', confidence: 0 },
		paid_to: { value: '', confidence: 0 },
		last4: { value: '', confidence: 0 }
	};

	// Normalize text: remove excessive whitespace but keep lines
	const normalizedText = text
		.split('\n')
		.map((line) => line.trim())
		.filter((line) => line.length > 0)
		.join('\n');

	// 1. Amount Extraction (optimized for Indian formats: ₹, INR, Rs, Paid, Debited)
	const amountRegex = /(?:₹|INR|RS\.?|PAID|DEBITED|AMOUNT|TOTAL)[:\s]*([\d,]+\.?\d*)/i;
	const amountMatch = normalizedText.match(amountRegex);
	if (amountMatch) {
		result.amount.value = amountMatch[1].replace(/,/g, '');
		result.amount.confidence = 0.9;
	}

	// 2. Date Extraction (DD-MM-YYYY, DD/MM/YY, etc.)
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/;
	const dateMatch = normalizedText.match(dateRegex);
	if (dateMatch) {
		result.date_time.value = dateMatch[1];
		result.date_time.confidence = 0.8;
	}

	// 3. Paid To / Merchant Extraction
	// Match until end of line to avoid capturing keywords from the next line
	const paidToRegex = /(?:PAID TO|TO|MERCHANT|VPA|UPI ID)[:\s]*([A-Z0-9.@][A-Z0-9\s.@]*?)(?:\n|$)/i;
	const paidToMatch = normalizedText.match(paidToRegex);
	if (paidToMatch) {
		const value = paidToMatch[1].trim().toUpperCase();
		if (value && !['BILL', 'PAYMENT', 'SUCCESSFUL'].includes(value)) {
			result.paid_to.value = value;
			result.paid_to.confidence = 0.7;
		}
	}

	// 4. Last 4 Digits
	const last4Regex = /(?:XXXX|CARD|A\/C|ACC|ENDING IN)[:\s]*(\d{4})/i;
	const last4Match = normalizedText.match(last4Regex);
	if (last4Match) {
		result.last4.value = last4Match[1];
		result.last4.confidence = 0.8;
	}

	return result;
}
