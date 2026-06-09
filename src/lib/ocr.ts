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

		return parseOCRText(text);
	} finally {
		// Securely delete the temporary file after processing
		await deleteReceipt(uri);
	}
}

export function parseOCRText(text: string): OCRResult {
	const result: OCRResult = {
		amount: { value: '', confidence: 0 },
		date_time: { value: '', confidence: 0 },
		paid_to: { value: '', confidence: 0 },
		last4: { value: '', confidence: 0 }
	};

	// 1. Amount Extraction (Indian Format)
	// Supports: ₹, INR, RS., RS, Total, Amount
	const amountRegex = /(?:₹|INR|RS\.?|TOTAL|AMOUNT)\s*(?:[:=])?\s*([\d,]+\.?\d*)/i;
	const amountMatch = text.match(amountRegex);
	if (amountMatch) {
		result.amount.value = amountMatch[1].replace(/,/g, '');
		result.amount.confidence = 0.9;
	} else {
		// Fallback for standalone currency-like numbers
		const fallbackAmountRegex = /([\d,]+\.\d{2})/;
		const fallbackMatch = text.match(fallbackAmountRegex);
		if (fallbackMatch) {
			result.amount.value = fallbackMatch[1].replace(/,/g, '');
			result.amount.confidence = 0.5;
		}
	}

	// 2. Date Extraction
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/;
	const dateMatch = text.match(dateRegex);
	if (dateMatch) {
		result.date_time.value = dateMatch[1];
		result.date_time.confidence = 0.95;
	}

	// 3. Paid To / Merchant Extraction
	// Heuristics for Indian apps like PhonePe, GPay
	const paidToRegex = /(?:PAID TO|MERCHANT|TO:?|Billed To|Biller)\s*[:=]?\s*([A-Z0-9.@][A-Z0-9\s.@]*)/i;
	const matches = Array.from(text.matchAll(new RegExp(paidToRegex, 'gi')));

	let bestMerchant = '';
	let bestMerchantConfidence = 0;

	for (const match of matches) {
		const extracted = match[1].trim().split('\n')[0].trim();
		// Avoid capturing noise if the match is too short or just numbers/symbols
		if (extracted.length > 2 && !extracted.match(/^[\d\s.,₹=:]+$/)) {
			// Prefer matches that don't start with 'TAL' (from TOTAL)
			if (extracted.toUpperCase().startsWith('TAL')) continue;

			bestMerchant = extracted;
			bestMerchantConfidence = 0.8;
			break;
		}
	}

	if (bestMerchant) {
		result.paid_to.value = bestMerchant;
		result.paid_to.confidence = bestMerchantConfidence;
	} else {
		// Try to capture common VPA/UPI ID formats
		const upiRegex = /([a-z0-9.\-_]+@[a-z]+)/i;
		const upiMatch = text.match(upiRegex);
		if (upiMatch) {
			result.paid_to.value = upiMatch[1];
			result.paid_to.confidence = 0.7;
		}
	}

	// 4. Last 4 Digits Extraction
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|BANK|Ref)\s*(?:[:=])?\s*(\d{4})/i;
	const last4Match = text.match(last4Regex);
	if (last4Match) {
		result.last4.value = last4Match[1];
		result.last4.confidence = 0.85;
	}

	return result;
}
