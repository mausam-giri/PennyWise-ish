import { TextRecognition } from '@pantrist/capacitor-plugin-ml-kit-text-recognition';

export interface OCRResult {
	amount: string;
	date_time: string;
	paid_to: string;
	last4: string;
}

export async function processReceipt(imagePath: string): Promise<OCRResult> {
	const { text } = await TextRecognition.detectText({ path: imagePath });
	return parseOCRText(text);
}

export function parseOCRText(text: string): OCRResult {
	const result: OCRResult = {
		amount: '',
		date_time: '',
		paid_to: '',
		last4: ''
	};

	// Regex for Indian Currency (₹ or INR followed by digits)
	const amountRegex = /(?:₹|INR|RS\.?)\s*([\d,]+\.?\d*)/i;
	const amountMatch = text.match(amountRegex);
	if (amountMatch) {
		result.amount = amountMatch[1].replace(/,/g, '');
	}

	// Regex for Date (DD-MM-YYYY, DD/MM/YY, etc.)
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/;
	const dateMatch = text.match(dateRegex);
	if (dateMatch) {
		result.date_time = dateMatch[1];
	}

	// Heuristics for "Paid to" or Merchant
	const paidToRegex = /(?:PAID TO|MERCHANT|TO:?)\s*([A-Z0-9\s]+)/i;
	const paidToMatch = text.match(paidToRegex);
	if (paidToMatch) {
		result.paid_to = paidToMatch[1].trim();
	}

	// Last 4 digits of card/account
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC)\s*(\d{4})/i;
	const last4Match = text.match(last4Regex);
	if (last4Match) {
		result.last4 = last4Match[1];
	}

	return result;
}
