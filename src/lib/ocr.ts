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
		// Read file as base64 as required by the plugin
		const file = await Filesystem.readFile({
			path: uri
		});

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: file.data as string
		});

		const result = parseOCRText(text);

		// Secure cleanup: delete the processed image from local storage
		await deleteReceipt(uri);

		return result;
	} catch (error) {
		console.error('OCR Processing Error:', error);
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

	if (!text) return result;

	// Regex for Indian Currency (₹ or INR followed by digits)
	// Optimized for Indian payment/UPI/bank receipt formats
	const amountRegex = /(?:₹|INR|RS\.?|TOTAL|AMT|AMOUNT)[:\s]*([\d,]+\.?\d*)/i;
	const amountMatch = text.match(amountRegex);
	if (amountMatch) {
		result.amount.value = amountMatch[1].replace(/,/g, '');
		result.amount.confidence = 0.9;
	}

	// Regex for Date (DD-MM-YYYY, DD/MM/YY, etc.)
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/;
	const dateMatch = text.match(dateRegex);
	if (dateMatch) {
		result.date_time.value = dateMatch[1];
		result.date_time.confidence = 0.85;
	}

	// Heuristics for "Paid to" or Merchant
	// WhatsApp/UPI common patterns
	const paidToRegex = /(?:PAID TO|MERCHANT|TO:?|TRANSFER TO|SENDING TO)[:\s]*([A-Z0-9\s.]{3,30})/i;
	const paidToMatch = text.match(paidToRegex);
	if (paidToMatch) {
		result.paid_to.value = paidToMatch[1].trim();
		result.paid_to.confidence = 0.8;
	}

	// Last 4 digits of card/account/UPI ID
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|UPI ID)[:\s]*(\d{4})/i;
	const last4Match = text.match(last4Regex);
	if (last4Match) {
		result.last4.value = last4Match[1];
		result.last4.confidence = 0.75;
	}

	return result;
}
