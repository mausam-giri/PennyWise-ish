import { CapacitorPluginMlKitTextRecognition } from '@pantrist/capacitor-plugin-ml-kit-text-recognition';
import { Filesystem } from '@capacitor/filesystem';

export interface OCRResult {
	amount: string;
	date_time: string;
	paid_to: string;
	last4: string;
	confidence: number;
}

export async function processReceipt(imagePath: string): Promise<OCRResult> {
	try {
		// Read the file as base64 because the plugin expects it
		const file = await Filesystem.readFile({ path: imagePath });
		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: file.data as string
		});

		// Clean up: If it's a temp file from share target, we might want to delete it
		// but that should be handled by the caller who knows the context.

		return parseOCRText(text);
	} catch (error) {
		console.error('OCR Error:', error);
		return { amount: '', date_time: '', paid_to: '', last4: '', confidence: 0 };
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

	const lines = text.split('\n');
	let matchCount = 0;

	// Regex for Indian Currency (₹ or INR followed by digits)
	// Optimized for Indian formats: 1,234.56
	const amountRegex = /(?:₹|INR|RS\.?|TOTAL|AMT|AMOUNT)[:\s]*([\d,]+\.?\d*)/i;
	const amountMatch = text.match(amountRegex);
	if (amountMatch) {
		result.amount = amountMatch[1].replace(/,/g, '');
		matchCount++;
	}

	// Regex for Date (DD-MM-YYYY, DD/MM/YY, Oct 20, 2023, etc.)
	const dateRegex = /(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4})|(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})|((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{2,4})/i;
	const dateMatch = text.match(dateRegex);
	if (dateMatch) {
		result.date_time = (dateMatch[1] || dateMatch[2] || dateMatch[3]).trim();
		matchCount++;
	}

	// Heuristics for "Paid to" or Merchant
	// Often at the top or after "Paid to" or "To:"
	// We want to avoid matching "TOTAL AMT" as merchant
	const paidToRegex = /(?:PAID TO|MERCHANT|TO|RECEIVER|BENEFICIARY)[:\s]+(?!TOTAL|AMT|AMOUNT)([A-Z0-9\s.]{3,30})/i;
	const paidToMatch = text.match(paidToRegex);
	if (paidToMatch) {
		result.paid_to = paidToMatch[1].trim();
		matchCount++;
	} else {
		// Fallback: first line might be the merchant name if it's not a common label
		for (const line of lines) {
			const cleanLine = line.trim();
			if (cleanLine.length > 2 && !/paid|received|success|transaction|date|total|amt|amount|cash|upi|ref|a\/c|acc/i.test(cleanLine)) {
				result.paid_to = cleanLine;
				break;
			}
		}
	}

	// Last 4 digits of card/account
	// Avoid matching long reference numbers by checking for boundary or common prefixes
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|BANK|ENDING IN|REF)[:\s]*(\d{4})\b/i;
	const last4Match = text.match(last4Regex);
	if (last4Match) {
		result.last4 = last4Match[1];
		matchCount++;
	} else {
		// Try to find 4 digits after some spaces if we have common labels
		const refRegex = /(?:REF|UPI)[:\s]*\d{8,}/i; // If it's a long ref, skip it
		const subText = text.replace(refRegex, '');
		const last4Fallback = subText.match(/(?:X{2,}|ACC|A\/C)[:\s]*(\d{4})/i);
		if (last4Fallback) {
			result.last4 = last4Fallback[1];
			matchCount++;
		}
	}

	result.confidence = matchCount / 4;

	return result;
}
