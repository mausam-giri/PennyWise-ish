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

		return result;
	} finally {
		// Secure cleanup: always delete the processed file
		try {
			await Filesystem.deleteFile({
				path: uri
			});
		} catch (e) {
			console.error('Failed to cleanup OCR file:', e);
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

	const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);

	// 1. Amount Extraction (INR/₹/Rs)
	// Supports: ₹ 1,234.56, INR 500, Rs. 100, RS 100
	const amountRegex = /(?:₹|INR|RS\.?|Rs\.?)\s*([\d,]+\.?\d*)/i;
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

	// 2. Date Extraction
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/;
	for (const line of lines) {
		const match = line.match(dateRegex);
		if (match) {
			result.date_time = {
				value: match[1],
				confidence: 0.8
			};
			break;
		}
	}

	// 3. Paid To / Merchant Heuristics
	// Prioritize lines after "PAID TO", "MERCHANT", or "TO"
	const merchantKeywords = ['PAID TO', 'MERCHANT', 'TO', 'TRANSFER TO'];
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i].toUpperCase();
		const keywordFound = merchantKeywords.find(k => line.includes(k));

		if (keywordFound) {
			let merchantName = '';
			const parts = lines[i].split(new RegExp(keywordFound, 'i'));
			if (parts[1] && parts[1].trim().length > 1) {
				merchantName = parts[1].trim().replace(/^[:\s-]+/, '');
			} else if (i + 1 < lines.length) {
				merchantName = lines[i + 1].trim();
			}

			if (merchantName && !isNoise(merchantName)) {
				result.paid_to = {
					value: merchantName.split('\n')[0].trim(),
					confidence: 0.85
				};
				break;
			}
		}
	}

	// Fallback for Paid To: UPI ID (VPA)
	if (!result.paid_to.value) {
		const vpaRegex = /[a-zA-Z0-9.\-_]+@[a-zA-Z]{2,}/;
		for (const line of lines) {
			const match = line.match(vpaRegex);
			if (match) {
				result.paid_to = {
					value: match[0],
					confidence: 0.7
				};
				break;
			}
		}
	}

	// 4. Last 4 digits (Card/Account/UPI)
	// Handles: XXXX 1234, A/C No. ...1234, Card ending in 1234
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|DEBITED FROM)[^0-9]*(\d{4})/i;
	for (const line of lines) {
		const match = line.match(last4Regex);
		if (match) {
			result.last4 = {
				value: match[1],
				confidence: 0.8
			};
			break;
		}
	}

	return result;
}

function isNoise(text: string): boolean {
	const noise = ['SUCCESS', 'SUCCESSFUL', 'COMPLETED', 'BILL', 'PAYMENT', 'TOTAL', 'AMT', 'AMOUNT'];
	return noise.includes(text.toUpperCase());
}
