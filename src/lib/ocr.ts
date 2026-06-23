import { CapacitorPluginMlKitTextRecognition } from '@pantrist/capacitor-plugin-ml-kit-text-recognition';
import { deleteReceipt, readReceiptAsBase64 } from './storage';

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

export async function processReceipt(imagePath: string): Promise<OCRResult> {
	try {
		const base64Image = await readReceiptAsBase64(imagePath);
		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({ base64Image });
		return parseOCRText(text);
	} finally {
		// Secure cleanup of the temporary image file
		try {
			await deleteReceipt(imagePath);
		} catch (e) {
			console.error('Failed to delete temporary receipt file:', e);
		}
	}
}

export function parseOCRText(text: string): OCRResult {
	const result: OCRResult = {
		amount: { value: '', confidence: 0 },
		date_time: { value: '', confidence: 0 },
		paid_to: { value: '', confidence: 0 },
		last4: { value: '', confidence: 0 }
	};

	// 1. Amount Extraction (Indian formats)
	const amountRegex = /(?:₹|INR|RS\.?|TOTAL|AMT)\s*:?\s*([\d,]+\.?\d*)/i;
	const amountMatch = text.match(amountRegex);
	if (amountMatch) {
		result.amount.value = amountMatch[1].replace(/,/g, '');
		result.amount.confidence = 0.9;
	}

	// 2. Date & Time Extraction
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/;
	const timeRegex = /(\d{1,2}:\d{2}(?::\d{2})?\s?(?:AM|PM)?)/i;

	const dateMatch = text.match(dateRegex);
	const timeMatch = text.match(timeRegex);

	if (dateMatch) {
		result.date_time.value = dateMatch[1];
		result.date_time.confidence = 0.8;
		if (timeMatch) {
			result.date_time.value += ` ${timeMatch[1]}`;
			result.date_time.confidence = 0.9;
		}
	}

	// 3. Paid To / Merchant Heuristics
	const paidToKeywords = /(?:PAID TO|MERCHANT|TO:?|RECEIVER|PAYEE)\s*:?\s*([A-Z0-9\s.@]+)/i;
	const paidToMatch = text.match(paidToKeywords);
	if (paidToMatch) {
		result.paid_to.value = paidToMatch[1].trim().split('\n')[0];
		result.paid_to.confidence = 0.85;
	} else {
		// Fallback: look for UPI ID (VPA)
		const vpaRegex = /([a-zA-Z0-9.\-_]+@[a-zA-Z0-9.\-_]+)/;
		const vpaMatch = text.match(vpaRegex);
		if (vpaMatch) {
			result.paid_to.value = vpaMatch[1];
			result.paid_to.confidence = 0.7;
		}
	}

	// 4. Last 4 Digits
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|DEBITED FROM)[^0-9]*(\d{4})/i;
	const last4Match = text.match(last4Regex);
	if (last4Match) {
		result.last4.value = last4Match[1];
		result.last4.confidence = 0.95;
	}

	return result;
}
