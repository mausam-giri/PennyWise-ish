import { CapacitorPluginMlKitTextRecognition } from '@pantrist/capacitor-plugin-ml-kit-text-recognition';
import { Filesystem, Directory } from '@capacitor/filesystem';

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
		// Read file as base64
		const file = await Filesystem.readFile({
			path: imagePath
		});

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: file.data as string
		});

		const result = parseOCRText(text);

		// Secure cleanup
		await Filesystem.deleteFile({
			path: imagePath
		}).catch(() => {});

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
	const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

	const result: OCRResult = {
		amount: { value: '', confidence: 0 },
		date_time: { value: '', confidence: 0 },
		paid_to: { value: '', confidence: 0 },
		last4: { value: '', confidence: 0 }
	};

	// 1. Amount Extraction (Indian Formats)
	// Supports ₹, INR, RS., and just numbers with decimals at the end
	const amountRegex = /(?:₹|INR|RS\.?|TOTAL[:\s]*|AMT[:\s]*)\s*([\d,]+\.\d{2})/i;
	const amountMatch = text.match(amountRegex);
	if (amountMatch) {
		result.amount = { value: amountMatch[1].replace(/,/g, ''), confidence: 0.9 };
	} else {
		// Fallback: look for any number that looks like a total at the bottom
		const moneyRegex = /([\d,]+\.\d{2})/g;
		const matches = [...text.matchAll(moneyRegex)];
		if (matches.length > 0) {
			const lastMatch = matches[matches.length - 1];
			result.amount = { value: lastMatch[1].replace(/,/g, ''), confidence: 0.6 };
		}
	}

	// 2. Date & Time Extraction
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/;
	const timeRegex = /(\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM)?)/i;
	const dateMatch = text.match(dateRegex);
	const timeMatch = text.match(timeRegex);

	if (dateMatch) {
		let dateTime = dateMatch[1];
		if (timeMatch) dateTime += ` ${timeMatch[1]}`;
		result.date_time = { value: dateTime, confidence: 0.9 };
	}

	// 3. Paid To (Merchant)
	// Often at the top or after "Paid to", "Merchant", "To:"
	const paidToRegex = /(?:PAID TO|MERCHANT|TO:?|FROM:?|BILL TO:?)\s*([A-Z0-9\s.]{3,30})/i;
	const paidToMatch = text.match(paidToRegex);
	if (paidToMatch) {
		result.paid_to = { value: paidToMatch[1].trim(), confidence: 0.8 };
	} else if (lines.length > 0) {
		// Heuristic: First line is often the merchant name
		result.paid_to = { value: lines[0], confidence: 0.4 };
	}

	// 4. Last 4 Digits (Card/Account/UPI Ref)
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|REF|UPI)\s*(\d{4})/i;
	const last4Match = text.match(last4Regex);
	if (last4Match) {
		result.last4 = { value: last4Match[1], confidence: 0.8 };
	}

	return result;
}
