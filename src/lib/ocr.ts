import { CapacitorPluginMlKitTextRecognition } from '@pantrist/capacitor-plugin-ml-kit-text-recognition';
import { Filesystem } from '@capacitor/filesystem';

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
		// Secure cleanup: delete the processed image from local storage immediately after text extraction
		try {
			await Filesystem.deleteFile({
				path: imagePath
			});
		} catch (e) {
			console.error('Failed to cleanup processed image:', e);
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

	// Clean text for better matching
	const cleanText = text.replace(/\n/g, ' ').toUpperCase();

	// Regex for Indian Currency (₹ or INR followed by digits) - optimized for UPI/GPay
	// Look for common patterns like "Total", "Paid", "Amount"
	const amountRegex = /(?:₹|INR|RS\.?|TOTAL[:\s]*|AMOUNT[:\s]*|PAID[:\s]*)\s*([\d,]+\.?\d*)/i;
	const amountMatch = cleanText.match(amountRegex);
	if (amountMatch) {
		result.amount = {
			value: amountMatch[1].replace(/,/g, ''),
			confidence: 0.9
		};
	}

	// Regex for Date (DD-MM-YYYY, DD/MM/YY, DD MMM YYYY, etc.)
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4}|\d{1,2}\s+(?:JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Z]*\s+\d{2,4})/i;
	const dateMatch = cleanText.match(dateRegex);
	if (dateMatch) {
		result.date_time = {
			value: dateMatch[1],
			confidence: 0.95
		};
	}

	// Heuristics for "Paid to" or Merchant - common in Indian apps
	const paidToRegex = /(?:PAID TO|MERCHANT|TO:?|BILL TO:?|TRANSFERRED TO)\s*([A-Z0-9\s.]{2,30})/i;
	const paidToMatch = cleanText.match(paidToRegex);
	if (paidToMatch) {
		result.paid_to = {
			value: paidToMatch[1].trim(),
			confidence: 0.8
		};
	}

	// Last 4 digits of card/account or UPI ID fragment
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|ACCOUNT|VPA[:\s]*.*)\s*(\d{4})/i;
	const last4Match = cleanText.match(last4Regex);
	if (last4Match) {
		result.last4 = {
			value: last4Match[1],
			confidence: 0.85
		};
	}

	return result;
}
