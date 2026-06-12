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

export async function processReceipt(imageUri: string): Promise<OCRResult> {
	try {
		// Read the image file as base64
		const readFile = await Filesystem.readFile({
			path: imageUri
		});

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: readFile.data as string
		});

		const result = parseOCRText(text);

		// Secure cleanup: delete the image after processing
		await Filesystem.deleteFile({
			path: imageUri
		}).catch((err) => console.error('Error deleting processed image:', err));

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

	if (!text) return result;

	const lines = text.split('\n');

	// 1. Amount Extraction (₹, INR, RS, etc.)
	const amountRegex = /(?:₹|INR|RS\.?|DEBITED|TOTAL|AMT)\s*:?\s*([\d,]+\.?\d*)/i;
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

	// 2. Date Extraction (DD-MM-YYYY, DD/MM/YY, etc.)
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/;
	for (const line of lines) {
		const match = line.match(dateRegex);
		if (match) {
			result.date_time = {
				value: match[1],
				confidence: 0.85
			};
			break;
		}
	}

	// 3. Paid To / Merchant Extraction
	const merchantKeywords = /(?:PAID TO|MERCHANT|TO|VPA|UPI ID)\s*:?\s*(.*)/i;
	for (let i = 0; i < lines.length; i++) {
		const match = lines[i].match(merchantKeywords);
		if (match) {
			let merchant = match[1].trim();
			// If it's just a keyword without name on same line, check next line
			if (!merchant && i + 1 < lines.length) {
				merchant = lines[i + 1].trim();
			}

			if (merchant && !/SUCCESS|COMPLETED|SUCCESSFUL|PAYMENT/i.test(merchant)) {
				result.paid_to = {
					value: merchant,
					confidence: 0.8
				};
				break;
			}
		}
	}

	// 4. Last 4 Digits
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|REF|TXN|ID)\s*:?\s*.*(\d{4})/i;
	for (const line of lines) {
		const match = line.match(last4Regex);
		if (match) {
			result.last4 = {
				value: match[1],
				confidence: 0.75
			};
			break;
		}
	}

	return result;
}
