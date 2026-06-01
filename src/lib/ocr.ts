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

/**
 * Processes a receipt image from a given URI using on-device ML Kit OCR.
 * Extracted data is parsed for Indian payment formats.
 * Deletes the image after processing.
 */
export async function processReceipt(uri: string): Promise<OCRResult> {
	try {
		// Read file as base64 for the OCR plugin
		const file = await Filesystem.readFile({ path: uri });
		const base64Image = file.data;

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: typeof base64Image === 'string' ? base64Image : ''
		});

		return parseOCRText(text);
	} finally {
		// Always cleanup the temporary file
		await deleteReceipt(uri).catch(console.error);
	}
}

export function parseOCRText(text: string): OCRResult {
	const result: OCRResult = {
		amount: { value: '', confidence: 0 },
		date_time: { value: '', confidence: 0 },
		paid_to: { value: '', confidence: 0 },
		last4: { value: '', confidence: 0 }
	};

	const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

	// 1. Amount Extraction (₹, INR, Total, Amount)
	const amountRegex = /(?:₹|INR|RS\.?|TOTAL|AMOUNT|AMT|BILL|DEBITED)[\s:]*([\d,]+\.?\d*)/i;
	for (const line of lines) {
		const match = line.match(amountRegex);
		if (match) {
			result.amount = { value: match[1].replace(/,/g, ''), confidence: 0.9 };
			break;
		}
	}

	// 2. Date Extraction (Normalized to YYYY-MM-DD)
	const dateRegex = /(\d{1,2})[-/\s]([A-Z]{3}|\d{1,2})[-/\s](\d{2,4})/i;
	for (const line of lines) {
		const match = line.match(dateRegex);
		if (match) {
			let [_, d, m, y] = match;
			if (y.length === 2) y = '20' + y;

			// Handle month names (Jan, Feb, etc.)
			const months: Record<string, string> = {
				JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06',
				JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12'
			};
			if (isNaN(parseInt(m))) {
				m = months[m.toUpperCase().substring(0, 3)] || '01';
			}

			const date = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
			result.date_time = { value: date, confidence: 0.8 };
			break;
		}
	}

	// 3. Paid To (Merchant / Beneficiary)
	// Heuristics for UPI names or Merchant titles
	const paidToKeywords = ['PAID TO', 'TO:', 'BENEFICIARY', 'MERCHANT', 'TRANSFER TO'];
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i].toUpperCase();
		const keyword = paidToKeywords.find((k) => line.includes(k));
		if (keyword) {
			const value = lines[i].substring(line.indexOf(keyword) + keyword.length).replace(/^[:\s]+/, '');
			if (value) {
				result.paid_to = { value, confidence: 0.85 };
				break;
			} else if (i + 1 < lines.length) {
				result.paid_to = { value: lines[i + 1], confidence: 0.8 };
				break;
			}
		}
	}

	// 4. Last 4 Digits
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|ENDING IN)\s*(\d{4})/i;
	for (const line of lines) {
		const match = line.match(last4Regex);
		if (match) {
			result.last4 = { value: match[1], confidence: 0.9 };
			break;
		}
	}

	return result;
}
