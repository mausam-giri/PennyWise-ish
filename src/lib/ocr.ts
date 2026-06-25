import { CapacitorPluginMlKitTextRecognition } from '@pantrist/capacitor-plugin-ml-kit-text-recognition';
import { readReceiptAsBase64, deleteReceipt } from './storage';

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
		const base64Image = await readReceiptAsBase64(imagePath);
		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({ base64Image });
		const result = parseOCRText(text);
		// Immediate secure cleanup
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
	const lines = text.split('\n');
	const result: OCRResult = {
		amount: { value: '', confidence: 0 },
		date_time: { value: '', confidence: 0 },
		paid_to: { value: '', confidence: 0 },
		last4: { value: '', confidence: 0 }
	};

	// Improved Amount Regex (Indian context)
	// Matches ₹, INR, RS, or just amount in various positions
	const amountRegex = /(?:₹|INR|RS\.?|TOTAL|AMT|AMOUNT)[:\s]*([\d,]+\.?\d*)/i;
	const amountMatch = text.match(amountRegex);
	if (amountMatch) {
		result.amount = { value: amountMatch[1].replace(/,/g, ''), confidence: 0.9 };
	} else {
		// Fallback: look for lines that look like prices
		const priceRegex = /([\d,]+\.\d{2})/;
		const priceMatch = text.match(priceRegex);
		if (priceMatch) {
			result.amount = { value: priceMatch[1].replace(/,/g, ''), confidence: 0.7 };
		}
	}

	// Improved Date & Time Regex
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})|(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4})/i;
	const timeRegex = /(\d{1,2}:\d{2}(?::\d{2})?\s?(?:AM|PM)?)/i;
	const dateMatch = text.match(dateRegex);
	const timeMatch = text.match(timeRegex);
	if (dateMatch) {
		let dt = dateMatch[0]; // Use match[0] because of multiple capture groups in dateRegex
		if (timeMatch) dt += ` ${timeMatch[1]}`;
		result.date_time = { value: dt, confidence: 0.9 };
	}

	// Improved Merchant/Paid To Extraction
	const merchantKeywords = ['PAID TO', 'MERCHANT', 'TO', 'BILL TO', 'STORE'];
	for (const keyword of merchantKeywords) {
		const regex = new RegExp(`(?:${keyword})\\s*:?\\s*([A-Z0-9.@][A-Z0-9\\s.@]*)(?:\\n|$)`, 'i');
		const match = text.match(regex);
		if (match) {
			let name = match[1].trim();
			// Heuristic: if name is empty or just noise, check next line
			if (name.length < 2 || /SUCCESS|SUCCESSFUL|COMPLETED/i.test(name)) {
				const keywordIndex = lines.findIndex(l => l.toUpperCase().includes(keyword));
				if (keywordIndex !== -1 && lines[keywordIndex + 1]) {
					name = lines[keywordIndex + 1].trim();
				}
			}
			// Filter out common noise
			if (name && !/SUCCESS|SUCCESSFUL|COMPLETED|BILL|PAYMENT|TOTAL|AMT/i.test(name)) {
				result.paid_to = { value: name.split('\n')[0], confidence: 0.8 };
				break;
			}
		}
	}

	// Fallback for Paid To: Search for VPA/UPI ID
	if (!result.paid_to.value) {
		const vpaRegex = /([a-zA-Z0-9.\-_]+@[a-zA-Z0-9]+)/;
		const vpaMatch = text.match(vpaRegex);
		if (vpaMatch) {
			result.paid_to = { value: vpaMatch[1], confidence: 0.7 };
		}
	}

	// Last 4 digits of card/account
	// Handles noise between keyword and digits (e.g., 'XXXX' or 'A/C NO.')
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|DEBITED FROM)[^0-9]*(\d{4})/i;
	const last4Match = text.match(last4Regex);
	if (last4Match) {
		result.last4 = { value: last4Match[1], confidence: 0.9 };
	}

	return result;
}
