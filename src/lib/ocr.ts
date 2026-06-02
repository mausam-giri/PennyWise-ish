import { CapacitorPluginMlKitTextRecognition as TextRecognition } from '@pantrist/capacitor-plugin-ml-kit-text-recognition';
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

/**
 * Processes a receipt image using ML Kit OCR.
 * Securely cleans up the file after processing.
 */
export async function processReceipt(uri: string): Promise<OCRResult> {
	try {
		const file = await Filesystem.readFile({ path: uri });
		const base64Image = file.data as string;

		const { text } = await TextRecognition.detectText({
			base64Image: base64Image
		});

		return parseOCRText(text);
	} finally {
		// Mandatory secure cleanup
		try {
			await deleteReceipt(uri);
		} catch (e) {
			console.error('Failed to cleanup receipt file:', e);
		}
	}
}

/**
 * Normalizes date from various formats to YYYY-MM-DD
 */
function normalizeDate(dateStr: string): string {
	// Simple normalization for common formats: DD/MM/YYYY, DD-MM-YYYY, DD MMM YYYY
	try {
		const d = new Date(dateStr);
		if (!isNaN(d.getTime())) {
			return d.toISOString().split('T')[0];
		}
	} catch (e) {
		// Ignore
	}
	return dateStr;
}

/**
 * Parses extracted text with regex optimized for Indian payment formats.
 */
export function parseOCRText(text: string): OCRResult {
	const lines = text.split('\n');

	const result: OCRResult = {
		amount: { value: '', confidence: 0 },
		date_time: { value: '', confidence: 0 },
		paid_to: { value: '', confidence: 0 },
		last4: { value: '', confidence: 0 }
	};

	// 1. Amount Detection (₹, INR, RS, etc.)
	const amountRegex = /(?:₹|INR|RS\.?|TOTAL|AMOUNT|DEBITED)\s*([\d,]+\.?\d*)/i;
	const amountMatch = text.match(amountRegex);
	if (amountMatch) {
		result.amount = {
			value: amountMatch[1].replace(/,/g, ''),
			confidence: 0.9
		};
	}

	// 2. Date Detection
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})|(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4})/i;
	const dateMatch = text.match(dateRegex);
	if (dateMatch) {
		result.date_time = {
			value: normalizeDate(dateMatch[0]),
			confidence: 0.85
		};
	}

	// 3. Merchant / "Paid to" Detection
	const paidToRegex = /(?:PAID TO|MERCHANT|TO:?|TRANSFER TO|BILL PAY|VPA)\s*([A-Z0-9.\s@]+)/i;
	const paidToMatch = text.match(paidToRegex);
	if (paidToMatch) {
		result.paid_to = {
			value: paidToMatch[1].trim().split('\n')[0],
			confidence: 0.8
		};
	} else if (lines.length > 0) {
		// Fallback: often the first line is the merchant name in UPI receipts
		result.paid_to = {
			value: lines[0].trim(),
			confidence: 0.4
		};
	}

	// 4. Last 4 Digits Detection
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|BANK|ACCOUNT)\s*(\d{4})/i;
	const last4Match = text.match(last4Regex);
	if (last4Match) {
		result.last4 = {
			value: last4Match[1],
			confidence: 0.95
		};
	}

	return result;
}
