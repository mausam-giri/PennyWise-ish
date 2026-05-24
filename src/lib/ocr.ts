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

export async function processReceipt(imagePath: string): Promise<OCRResult> {
	try {
		const contents = await Filesystem.readFile({
			path: imagePath
		});

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: contents.data as string
		});

		const result = parseOCRText(text);

		// Secure cleanup
		await deleteReceipt(imagePath);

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

	const lines = text.split('\n');

	// Amount extraction (optimized for Indian receipts)
	const amountRegex = /(?:₹|INR|RS\.?|TOTAL|PAID|AMT)\s*([\d,]+\.?\d*)/i;
	for (const line of lines) {
		const match = line.match(amountRegex);
		if (match) {
			result.amount = {
				value: match[1].replace(/,/g, ''),
				confidence: 0.9
			};
			break;
		}
	}

	// Date extraction
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})|(\d{1,2}\s+[A-Z]{3,}\s+\d{4})/i;
	for (const line of lines) {
		const match = line.match(dateRegex);
		if (match) {
			result.date_time = {
				value: match[0],
				confidence: 0.8
			};
			break;
		}
	}

	// Paid to / Merchant extraction
	const paidToKeywords = ['PAID TO', 'MERCHANT', 'TO:', 'TRANSFER TO', 'BILLER'];
	for (const line of lines) {
		for (const keyword of paidToKeywords) {
			if (line.toUpperCase().includes(keyword)) {
				const value = line.replace(new RegExp(keyword, 'i'), '').trim();
				if (value) {
					result.paid_to = { value, confidence: 0.7 };
					break;
				}
			}
		}
		if (result.paid_to.value) break;
	}

	// Fallback for paid_to: look for UPI IDs or common patterns
	if (!result.paid_to.value) {
		const upiRegex = /([a-zA-Z0-9.\-_]+@[a-zA-Z]{3,})/;
		for (const line of lines) {
			const match = line.match(upiRegex);
			if (match) {
				result.paid_to = { value: match[1], confidence: 0.6 };
				break;
			}
		}
	}

	// Last 4 digits
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|REF|ID)\s*(\d{4})/i;
	for (const line of lines) {
		const match = line.match(last4Regex);
		if (match) {
			result.last4 = { value: match[1], confidence: 0.8 };
			break;
		}
	}

	return result;
}
