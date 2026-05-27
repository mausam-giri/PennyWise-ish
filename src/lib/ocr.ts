import { CapacitorPluginMlKitTextRecognition } from '@pantrist/capacitor-plugin-ml-kit-text-recognition';
import { readFileAsBase64, deleteReceipt } from './storage';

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
		const base64Image = await readFileAsBase64(imageUri);
		const result = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: base64Image
		});
		return parseOCRText(result.text);
	} catch (error) {
		console.error('OCR processing failed:', error);
		return {
			amount: { value: '', confidence: 0 },
			date_time: { value: '', confidence: 0 },
			paid_to: { value: '', confidence: 0 },
			last4: { value: '', confidence: 0 }
		};
	} finally {
		// Secure cleanup: delete the temp image after processing
		try {
			await deleteReceipt(imageUri);
		} catch (cleanupError) {
			console.warn('Failed to cleanup temp receipt image:', cleanupError);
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

	// Clean and normalize text
	const cleanText = text.toUpperCase();

	// Regex for Indian Currency (₹ or INR followed by digits)
	const amountRegex = /(?:₹|INR|RS\.?|TOTAL AMOUNT|AMOUNT PAID|PAYMENT OF)\s*[:]*\s*([\d,]+\.?\d*)/i;
	const amountMatch = cleanText.match(amountRegex);
	if (amountMatch) {
		result.amount.value = amountMatch[1].replace(/,/g, '');
		result.amount.confidence = 0.9; // Heuristic confidence
	}

	// Date regex (DD-MM-YYYY, DD/MM/YY, etc.)
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/;
	const dateMatch = cleanText.match(dateRegex);
	if (dateMatch) {
		result.date_time.value = dateMatch[1];
		result.date_time.confidence = 0.95;
	}

	// Heuristics for "Paid to" or Merchant
	const paidToKeywords = ['PAID TO', 'MERCHANT', 'TO:', 'SENT TO', 'BENEFICIARY', 'TRANSFER TO'];
	for (const keyword of paidToKeywords) {
		const regex = new RegExp(`${keyword}\\s*[:]*\\s*([A-Z0-9\\s&]+)(?=\\n|$)`, 'i');
		const match = cleanText.match(regex);
		if (match) {
			result.paid_to.value = match[1].trim();
			result.paid_to.confidence = 0.85;
			break;
		}
	}

	// Last 4 digits of card/account/UPI
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|DEBITED FROM|FROM)\s*[:]*\s*.*?(\d{4})(?=\s|$)/i;
	const last4Match = cleanText.match(last4Regex);
	if (last4Match) {
		result.last4.value = last4Match[1];
		result.last4.confidence = 0.9;
	}

	return result;
}
