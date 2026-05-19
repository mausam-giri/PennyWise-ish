import { CapacitorPluginMlKitTextRecognition } from '@pantrist/capacitor-plugin-ml-kit-text-recognition';
import { Filesystem } from '@capacitor/filesystem';

export interface OCRResult {
	amount: string;
	date_time: string;
	paid_to: string;
	last4: string;
	confidence: number;
}

export async function processReceipt(uri: string): Promise<OCRResult> {
	try {
		// Read file as base64 since the plugin expects base64Image
		const file = await Filesystem.readFile({
			path: uri
		});

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: file.data as string
		});

		const parsed = parseOCRText(text);

		// Secure cleanup: the uri might be a temporary file from sharing
		try {
			await Filesystem.deleteFile({ path: uri });
		} catch (e) {
			// Silently fail if file can't be deleted (e.g. read-only or already gone)
		}

		return parsed;
	} catch (error) {
		console.error('OCR processing failed:', error);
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

	if (!text) return result;

	// Improved regex for Indian Currency (₹, INR, RS., etc.)
	// Handles cases like "Paid ₹500.00", "Total: INR 1,250", etc.
	const amountRegex = /(?:₹|INR|RS\.?|TOTAL|AMOUNT|PAID)\s*[:\-]?\s*([\d,]+\.?\d*)/i;
	const amountMatch = text.match(amountRegex);
	if (amountMatch) {
		result.amount = amountMatch[1].replace(/,/g, '');
		result.confidence += 0.4;
	}

	// Improved Date/Time regex (DD-MM-YYYY, DD/MM/YY, YYYY-MM-DD, etc.)
	const dateRegex = /(\d{1,4}[-/]\d{1,2}[-/]\d{2,4}(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?)/;
	const dateMatch = text.match(dateRegex);
	if (dateMatch) {
		result.date_time = dateMatch[1];
		result.confidence += 0.2;
	}

	// Heuristics for "Paid to", Merchant, or UPI ID
	// Common in GPay, PhonePe, Paytm
	const paidToRegex = /(?:PAID TO|MERCHANT|TO:?|TRANSFER TO|VPA|UPI ID)\s*[:\-]?\s*([A-Z0-9\.\-\s]{3,30})/i;
	const paidToMatch = text.match(paidToRegex);
	if (paidToMatch) {
		result.paid_to = paidToMatch[1].trim().split('\n')[0]; // Take first line
		result.confidence += 0.2;
	}

	// Last 4 digits of card/account/transaction
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|TRANS|REF|TXN)\s*[:\-]?\s*(\d{4})/i;
	const last4Match = text.match(last4Regex);
	if (last4Match) {
		result.last4 = last4Match[1];
		result.confidence += 0.2;
	}

	return result;
}
