import { CapacitorPluginMlKitTextRecognition } from '@pantrist/capacitor-plugin-ml-kit-text-recognition';
import { Filesystem } from '@capacitor/filesystem';
import { deleteReceipt } from '$lib/storage';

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
		const file = await Filesystem.readFile({
			path: imagePath
		});
		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: file.data as string
		});
		const result = parseOCRText(text);
		return result;
	} finally {
		// Secure cleanup: delete processed image from local storage
		await deleteReceipt(imagePath);
	}
}

export function parseOCRText(text: string): OCRResult {
	const result: OCRResult = {
		amount: { value: '', confidence: 0 },
		date_time: { value: '', confidence: 0 },
		paid_to: { value: '', confidence: 0 },
		last4: { value: '', confidence: 0 }
	};

	if (!text) return result;

	// Improved Amount Regex (Indian context: ₹, INR, RS, etc.)
	const amountRegex = /(?:₹|INR|RS\.?|TOTAL|AMT|AMOUNT)\s*:?\s*([\d,]+\.?\d*)/i;
	const amountMatch = text.match(amountRegex);
	if (amountMatch) {
		result.amount.value = amountMatch[1].replace(/,/g, '');
		result.amount.confidence = 0.9;
	} else {
		// Fallback for just digits if it looks like a total
		const fallbackAmountRegex = /(?:TOTAL|PAID)\s*:?\s*([\d,]+\.\d{2})/i;
		const fallbackMatch = text.match(fallbackAmountRegex);
		if (fallbackMatch) {
			result.amount.value = fallbackMatch[1].replace(/,/g, '');
			result.amount.confidence = 0.7;
		}
	}

	// Improved Date & Time Regex
	// Supports: DD-MM-YYYY, DD/MM/YY, DD MMM YYYY, and common time formats
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})|(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4})/i;
	const timeRegex = /(\d{1,2}:\d{2}(?::\d{2})?\s?(?:AM|PM)?)/i;

	const dateMatch = text.match(dateRegex);
	const timeMatch = text.match(timeRegex);

	if (dateMatch) {
		result.date_time.value = dateMatch[0];
		if (timeMatch) {
			result.date_time.value += ` ${timeMatch[0]}`;
		}
		result.date_time.confidence = 0.9;
	}

	// Improved Merchant/Paid To Heuristics
	// Often found after "PAID TO", "MERCHANT", or at the beginning of UPI receipts
	const paidToKeywords = /(?:PAID TO|MERCHANT|TO:?|RECEIVER|PAYEE)\s*:?\s*([A-Z0-9\s.@]+)/i;
	const paidToMatch = text.match(paidToKeywords);
	if (paidToMatch && paidToMatch[1]) {
		const merchant = paidToMatch[1].trim().split('\n')[0];
		// Filter out noise like "SUCCESS", "COMPLETED", etc.
		if (!/^(SUCCESS|COMPLETED|BILL|PAYMENT|TOTAL|AMT)$/i.test(merchant)) {
			result.paid_to.value = merchant;
			result.paid_to.confidence = 0.85;
		}
	}

	// Last 4 digits (Card, Account, or UPI reference)
	// Regex for: XXXX 1234, A/C No. ...1234, etc.
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|DEBITED FROM|REF)\s*[^0-9]*(\d{4})/i;
	const last4Match = text.match(last4Regex);
	if (last4Match) {
		result.last4.value = last4Match[1];
		result.last4.confidence = 0.8;
	}

	return result;
}
