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

export async function processReceipt(imageUri: string): Promise<OCRResult> {
	try {
		// Read file as base64 for ML Kit
		const file = await Filesystem.readFile({
			path: imageUri
		});

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: file.data as string
		});

		const result = parseOCRText(text);

		// Secure cleanup
		await deleteReceipt(imageUri);

		return result;
	} catch (error) {
		console.error('OCR Processing error:', error);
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

	// 1. Amount Extraction (optimized for Indian formats)
	// Supports ₹, INR, RS, RS., and just digits with decimals
	const amountRegex = /(?:₹|INR|RS\.?|TOTAL|AMT)\s*:?\s*([\d,]+(?:\.\d{2})?)/i;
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

	// 2. Date and Time Extraction
	// DD-MM-YYYY, DD/MM/YY, etc. + Optional Time
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/;
	const timeRegex = /(\d{1,2}:\d{2}(?::\d{2})?\s?(?:AM|PM)?)/i;

	for (const line of lines) {
		const dateMatch = line.match(dateRegex);
		if (dateMatch) {
			const timeMatch = line.match(timeRegex);
			result.date_time = {
				value: `${dateMatch[1]}${timeMatch ? ' ' + timeMatch[1] : ''}`.trim(),
				confidence: 0.85
			};
			break;
		}
	}

	// 3. Merchant / "Paid to" Extraction
	// Heuristics for Indian apps (GPay, PhonePe, Paytm)
	const paidToKeywords = /PAID TO|MERCHANT|TO|BENEFICIARY/i;
	const filters = /SUCCESS|SUCCESSFUL|COMPLETED|BILL|PAYMENT|TOTAL|AMT|INR|RS/i;

	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		if (paidToKeywords.test(line)) {
			// Often the name is on the same line or the NEXT line
			let merchant = line.replace(paidToKeywords, '').replace(/[:\-]/g, '').trim();

			if (!merchant && i + 1 < lines.length) {
				merchant = lines[i + 1].trim();
			}

			// Clean up merchant name
			merchant = merchant.split('\n')[0].trim();

			if (merchant && !filters.test(merchant)) {
				result.paid_to = {
					value: merchant,
					confidence: 0.8
				};
				break;
			}
		}
	}

	// Fallback for Merchant: Look for UPI ID (VPA)
	if (!result.paid_to.value) {
		const upiRegex = /([a-zA-Z0-9.\-_]+@[a-zA-Z0-9.\-_]+)/;
		for (const line of lines) {
			const match = line.match(upiRegex);
			if (match) {
				result.paid_to = {
					value: match[1],
					confidence: 0.7
				};
				break;
			}
		}
	}

	// 4. Last 4 Digits (Card or Account)
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|DEBITED FROM)[^0-9]*(\d{4})/i;
	for (const line of lines) {
		const match = line.match(last4Regex);
		if (match) {
			result.last4 = {
				value: match[1],
				confidence: 0.9
			};
			break;
		}
	}

	return result;
}
