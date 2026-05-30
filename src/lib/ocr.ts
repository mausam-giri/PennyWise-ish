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

export async function processReceipt(imageUri: string): Promise<OCRResult> {
	try {
		// Read file as Base64 for the plugin
		const file = await Filesystem.readFile({
			path: imageUri
		});

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: file.data as string
		});

		const parsed = parseOCRText(text);

		// Secure cleanup of the temp file
		await deleteReceipt(imageUri);

		return parsed;
	} catch (error) {
		console.error('OCR processing failed:', error);
		// Return empty result on failure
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

	const lines = text.split('\n').map((l) => l.trim()).filter((l) => l.length > 0);

	// 1. Amount Extraction (optimized for Indian formats)
	const amountRegex = /(?:₹|INR|RS\.?)\s*([\d,]+\.\d{2}|[\d,]+)/i;
	const amountMatch = text.match(amountRegex);
	if (amountMatch) {
		result.amount.value = amountMatch[1].replace(/,/g, '');
		// Higher confidence if it includes a currency symbol
		result.amount.confidence = amountMatch[0].match(/₹|INR|RS/i) ? 0.95 : 0.85;
	} else {
		// Fallback: look for common UPI transaction amount patterns
		const upiAmountRegex = /Paid\s+(?:₹|INR)?\s*([\d,]+\.?\d*)/i;
		const upiMatch = text.match(upiAmountRegex);
		if (upiMatch) {
			result.amount.value = upiMatch[1].replace(/,/g, '');
			result.amount.confidence = 0.8;
		}
	}

	// 2. Date and Time Extraction
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})|(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4})/i;
	const dateMatch = text.match(dateRegex);
	if (dateMatch) {
		result.date_time.value = dateMatch[0];
		result.date_time.confidence = 0.9;
	}

	// 3. Paid To (Merchant) Extraction
	const paidToRegex = /(?:PAID TO|TRANSFER TO|TO:?|MERCHANT:?)\s*([A-Z0-9\s&]{3,})/i;
	const paidToMatch = text.match(paidToRegex);
	if (paidToMatch) {
		result.paid_to.value = paidToMatch[1].trim().split('\n')[0];
		result.paid_to.confidence = 0.9;
	} else if (lines.length > 0) {
		// Heuristic: Often the first line that is not a number/date is the merchant
		for (const line of lines) {
			if (line.length > 3 && !line.match(/\d/) && !line.match(/Paid|Total|Amount/i)) {
				result.paid_to.value = line;
				result.paid_to.confidence = 0.6; // Lower confidence for heuristic
				break;
			}
		}
	}

	// 4. Last 4 Digits Extraction
	const last4Regex = /(?:CARD|A\/C|ACC|ACCOUNT|XX|X{2,})\s*(\d{4})/i;
	const last4Match = text.match(last4Regex);
	if (last4Match) {
		result.last4.value = last4Match[1];
		result.last4.confidence = 0.95;
	}

	return result;
}
