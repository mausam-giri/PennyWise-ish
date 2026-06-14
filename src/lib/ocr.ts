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
		// Read file as base64 for OCR plugin
		const file = await Filesystem.readFile({
			path: uri
		});

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: file.data as string
		});

		const result = parseOCRText(text);

		// Secure cleanup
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
	const lines = text.split('\n').map((l) => l.trim().toUpperCase());

	const result: OCRResult = {
		amount: { value: '', confidence: 0 },
		date_time: { value: '', confidence: 0 },
		paid_to: { value: '', confidence: 0 },
		last4: { value: '', confidence: 0 }
	};

	// 1. Amount Extraction (optimized for ₹, INR, RS, and common Indian patterns)
	const amountRegex = /(?:₹|INR|RS\.?|TOTAL|AMT)\s*:?\s*([\d,]+\.?\d*)/i;
	const amountMatch = text.match(amountRegex);
	if (amountMatch) {
		result.amount = {
			value: amountMatch[1].replace(/,/g, ''),
			confidence: 0.9
		};
	} else {
		// Fallback: look for stand-alone numbers that look like prices
		const fallbackAmountRegex = /(?:\s|^)([\d,]+\.\d{2})(?:\s|$)/;
		const fallbackMatch = text.match(fallbackAmountRegex);
		if (fallbackMatch) {
			result.amount = {
				value: fallbackMatch[1].replace(/,/g, ''),
				confidence: 0.6
			};
		}
	}

	// 2. Date Extraction (DD-MM-YYYY, DD/MM/YY, etc.)
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/;
	const dateMatch = text.match(dateRegex);
	if (dateMatch) {
		result.date_time = {
			value: dateMatch[1],
			confidence: 0.9
		};
	}

	// 3. Paid To / Merchant (Heuristics for Indian apps)
	// Keywords: PAID TO, MERCHANT, TO:, VPA, UPI ID
	const merchantRegex = /(?:PAID TO|MERCHANT|TO)\s*:?\s*([A-Z0-9.@][A-Z0-9\s.@]*)/i;
	const merchantMatch = text.match(merchantRegex);

	if (merchantMatch) {
		let name = merchantMatch[1].split('\n')[0].trim();
		// Clean up common noise
		name = name.replace(/(SUCCESS|SUCCESSFUL|COMPLETED|BILL|PAYMENT|TOTAL|AMT).*/i, '').trim();
		if (name) {
			result.paid_to = { value: name, confidence: 0.8 };
		}
	}

	// If not found, look at the line immediately following 'PAID TO' or 'MERCHANT'
	if (!result.paid_to.value) {
		for (let i = 0; i < lines.length; i++) {
			if (lines[i].includes('PAID TO') || lines[i].includes('MERCHANT')) {
				if (lines[i + 1]) {
					const nextLine = lines[i + 1].replace(/(SUCCESS|SUCCESSFUL|COMPLETED).*/i, '').trim();
					if (nextLine && nextLine.length > 2) {
						result.paid_to = { value: nextLine, confidence: 0.7 };
						break;
					}
				}
			}
		}
	}

	// 4. Last 4 Digits
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|DEBITED FROM)\s*:?\s*([0-9]{4})/i;
	const last4Match = text.match(last4Regex);
	if (last4Match) {
		result.last4 = {
			value: last4Match[1],
			confidence: 0.9
		};
	}

	return result;
}
