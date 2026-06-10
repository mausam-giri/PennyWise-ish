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
 * Processes a receipt image using ML Kit OCR and extracts key fields.
 * Securely deletes the temp image after processing.
 */
export async function processReceipt(imageUri: string): Promise<OCRResult> {
	try {
		// Read file as base64 for the OCR plugin
		const file = await Filesystem.readFile({ path: imageUri });
		const base64Image = file.data as string;

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: base64Image
		});

		const result = parseOCRText(text);

		// Secure cleanup
		await deleteReceipt(imageUri);

		return result;
	} catch (error) {
		console.error('OCR Processing Error:', error);
		// Return empty result on failure
		return {
			amount: { value: '', confidence: 0 },
			date_time: { value: '', confidence: 0 },
			paid_to: { value: '', confidence: 0 },
			last4: { value: '', confidence: 0 }
		};
	}
}

/**
 * Parses raw OCR text using regex and heuristics optimized for Indian payment receipts.
 */
export function parseOCRText(text: string): OCRResult {
	const lines = text.split('\n').map((l) => l.trim().toUpperCase());
	const fullText = lines.join(' ');

	const result: OCRResult = {
		amount: { value: '', confidence: 0 },
		date_time: { value: '', confidence: 0 },
		paid_to: { value: '', confidence: 0 },
		last4: { value: '', confidence: 0 }
	};

	// 1. Extract Amount (Handles ₹, RS, INR, and raw numbers with decimals)
	// Optimized for Indian contexts: ₹ 500.00, Rs. 1,200.50, PAID 450
	const amountRegex = /(?:₹|INR|RS\.?|PAID|DEBITED)\s*([\d,]+\.\d{2}|[\d,]+(?:\.\d{1,2})?)/i;
	const amountMatch = fullText.match(amountRegex);
	if (amountMatch) {
		result.amount = {
			value: amountMatch[1].replace(/,/g, ''),
			confidence: 0.9
		};
	}

	// 2. Extract Date/Time
	// Formats: DD-MM-YYYY, DD/MM/YY, 12 JAN 2024, etc.
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})|(\d{1,2}\s(?:JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\s\d{2,4})/i;
	const dateMatch = fullText.match(dateRegex);
	if (dateMatch) {
		result.date_time = {
			value: dateMatch[0],
			confidence: 0.85
		};
	}

	// 3. Extract Merchant / Paid To
	// Heuristics for UPI/GPay/PhonePe: "Paid to NAME", "To: NAME"
	// Also looks for common UPI handles
	const paidToRegex = /(?:PAID TO|TRANSFER TO|TO:?)\s*([A-Z0-9\s.]{3,30})/i;
	const paidToMatch = fullText.match(paidToRegex);
	if (paidToMatch) {
		// Clean up common noise
		const name = paidToMatch[1].replace(/(?:ON|AT|VIA|USING|FROM).*/, '').trim();
		result.paid_to = {
			value: name,
			confidence: 0.8
		};
	} else {
		// Fallback: look for VPA/UPI ID which usually follows the name
		const vpaRegex = /([A-Z0-9.]{3,})@([A-Z]{3,})/i;
		const vpaMatch = fullText.match(vpaRegex);
		if (vpaMatch) {
			result.paid_to = {
				value: vpaMatch[1],
				confidence: 0.7
			};
		}
	}

	// 4. Extract Last 4 Digits (Card/Account)
	// Formats: XXXX 1234, A/c XX1234, CARD: 1234, ENDING IN 1234
	const last4Regex = /(?:X{2,}|CARD|A\/C|ACC|ACCOUNT|ENDING IN)\s*(\d{4})/i;
	const last4Match = fullText.match(last4Regex);
	if (last4Match) {
		result.last4 = {
			value: last4Match[1],
			confidence: 0.95
		};
	}

	return result;
}
