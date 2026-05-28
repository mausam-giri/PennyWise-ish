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
		// Read file as base64 as required by the plugin
		const file = await Filesystem.readFile({
			path: imageUri
		});

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: file.data as string
		});

		const result = parseOCRText(text);

		// Secure cleanup of temp file
		await deleteReceipt(imageUri);

		return result;
	} catch (error) {
		console.error('OCR Processing failed:', error);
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

	const lines = text.split('\n');

	// 1. Amount Extraction (₹, INR, RS., Total)
	const amountRegex = /(?:₹|INR|RS\.?|TOTAL|AMT|AMOUNT)[:\s]*([\d,]+\.?\d*)/i;
	for (const line of lines) {
		const match = line.match(amountRegex);
		if (match) {
			const val = match[1].replace(/,/g, '');
			if (val && parseFloat(val) > 0) {
				result.amount = { value: val, confidence: 0.9 };
				break;
			}
		}
	}

	// 2. Date Extraction (DD-MM-YYYY, DD/MM/YY, etc.)
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/;
	for (const line of lines) {
		const match = line.match(dateRegex);
		if (match) {
			result.date_time = { value: match[1], confidence: 0.8 };
			break;
		}
	}

	// 3. Paid To / Merchant Extraction
	const merchantKeywords = ['PAID TO', 'MERCHANT', 'TO:', 'VPA', 'UPI ID', 'PAYEE'];
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i].toUpperCase();
		for (const kw of merchantKeywords) {
			if (line.includes(kw)) {
				let merchant = line.split(kw)[1]?.trim();
				// If the line only contains the keyword, check the next line
				if (!merchant && i + 1 < lines.length) {
					merchant = lines[i + 1].trim();
				}
				if (merchant && merchant.length > 2) {
					result.paid_to = { value: merchant, confidence: 0.7 };
					break;
				}
			}
		}
		if (result.paid_to.value) break;
	}

	// 4. Last 4 Digits (Card, Account, UPI)
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|ACCOUNT|ENDING IN)\s*(\d{4})/i;
	for (const line of lines) {
		const match = line.match(last4Regex);
		if (match) {
			result.last4 = { value: match[1], confidence: 0.85 };
			break;
		}
	}

	return result;
}
