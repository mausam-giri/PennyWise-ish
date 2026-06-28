import { TextRecognition } from '@pantrist/capacitor-plugin-ml-kit-text-recognition';
import { readReceiptAsBase64, deleteReceipt } from './storage';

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
		// Read file as base64 for ML Kit
		const base64Image = await readReceiptAsBase64(imageUri);
		const { text } = await TextRecognition.detectText({ base64Image });

		const result = parseOCRText(text);

		// Cleanup temp file
		await deleteReceipt(imageUri);

		return result;
	} catch (error) {
		console.error('OCR processing failed:', error);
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

	// 1. Extract Amount
	// Support ₹, RS, INR, Rs. with decimals and commas
	const amountRegex = /(?:₹|INR|RS\.?)\s*([\d,]+\.?\d*)/i;
	const amountMatch = text.match(amountRegex);
	if (amountMatch) {
		result.amount.value = amountMatch[1].replace(/,/g, '');
		result.amount.confidence = 0.9;
	}

	// 2. Extract Date
	// Support DD-MM-YYYY, DD/MM/YY, and Month Names
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})|(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4})/i;
	const dateMatch = text.match(dateRegex);
	if (dateMatch) {
		result.date_time.value = dateMatch[0];
		result.date_time.confidence = 0.8;
	}

	// 3. Extract Merchant (Paid to)
	// Common Indian patterns: PAID TO, TO:, MERCHANT:, SPENT ON ... AT
	const merchantRegex = /(?:PAID TO|MERCHANT|TO:?)\s*([A-Z0-9\s.*&]+)/i;
	const merchantMatch = text.match(merchantRegex);
	if (merchantMatch) {
		result.paid_to.value = merchantMatch[1].trim().split('\n')[0];
		result.paid_to.confidence = 0.8;
	} else {
		// Fallback for "SPENT ON ... AT [MERCHANT]"
		const spentAtRegex = /SPENT ON .* AT\s+([A-Z0-9\s.*&]+?)(?:\s+ON\s+|$)/i;
		const spentAtMatch = text.match(spentAtRegex);
		if (spentAtMatch) {
			result.paid_to.value = spentAtMatch[1].trim();
			result.paid_to.confidence = 0.7;
		}
	}

	// 4. Extract Last 4 digits
	// Support XXXX 1234, CARD 1234, A/C 1234, etc.
	const last4Regex = /(?:X{2,}|CARD|A\/C|ACC|DEBITED FROM)\s*[^0-9]*(\d{4})/i;
	const last4Match = text.match(last4Regex);
	if (last4Match) {
		result.last4.value = last4Match[1];
		result.last4.confidence = 0.9;
	}

	return result;
}
