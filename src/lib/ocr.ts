import { CapacitorPluginMlKitTextRecognition } from '@pantrist/capacitor-plugin-ml-kit-text-recognition';
import { deleteReceipt } from '$lib/storage';
import { Filesystem } from '@capacitor/filesystem';

export interface OCRResult {
	amount: string;
	amount_confidence: number;
	date_time: string;
	date_time_confidence: number;
	paid_to: string;
	paid_to_confidence: number;
	last4: string;
	last4_confidence: number;
}

export async function processReceipt(imagePath: string): Promise<OCRResult> {
	try {
		// Read file as base64 for the plugin
		const file = await Filesystem.readFile({
			path: imagePath
		});

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: file.data as string
		});
		const result = parseOCRText(text);
		return result;
	} finally {
		// Mandatory secure cleanup
		await cleanupReceipt(imagePath);
	}
}

export async function cleanupReceipt(imagePath: string): Promise<void> {
	await deleteReceipt(imagePath);
}

export function parseOCRText(text: string): OCRResult {
	const result: OCRResult = {
		amount: '',
		amount_confidence: 0,
		date_time: '',
		date_time_confidence: 0,
		paid_to: '',
		paid_to_confidence: 0,
		last4: '',
		last4_confidence: 0
	};

	// Amount Regex: ₹ or INR or RS followed by digits, including cases like "Total Amount: ₹100"
	const amountRegex = /(?:₹|INR|RS\.?|TOTAL AMOUNT:?\s*(?:₹|INR|RS\.?))\s*([\d,]+\.?\d*)/i;
	const amountMatch = text.match(amountRegex);
	if (amountMatch) {
		result.amount = amountMatch[1].replace(/,/g, '');
		result.amount_confidence = 0.95;
	}

	// Date Regex: DD-MM-YYYY, DD/MM/YY, YYYY-MM-DD, etc.
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})|(\d{4}[-/]\d{1,2}[-/]\d{1,2})/;
	const dateMatch = text.match(dateRegex);
	if (dateMatch) {
		result.date_time = dateMatch[0];
		result.date_time_confidence = 0.9;
	}

	// Paid To: Heuristics for Indian apps
	// Look for UPI IDs (e.g., merchant@okaxis)
	const upiRegex = /([a-zA-Z0-9.\-_]+@[a-zA-Z]{2,})/;
	const upiMatch = text.match(upiRegex);

	const paidToRegex = /(?:PAID TO|MERCHANT|TO:?|TRANSFERRED TO|SENDER:?|BENEFICIARY:?)\s*([A-Z0-9\s.]{3,})/i;
	const paidToMatch = text.match(paidToRegex);

	if (paidToMatch && paidToMatch[1]) {
		result.paid_to = paidToMatch[1].trim().split('\n')[0];
		result.paid_to_confidence = 0.85;
	} else if (upiMatch) {
		result.paid_to = upiMatch[1];
		result.paid_to_confidence = 0.9;
	}

	// Last 4 digits: Account or Card
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|ACCOUNT)\s*(\d{4})/i;
	const last4Match = text.match(last4Regex);
	if (last4Match) {
		result.last4 = last4Match[1];
		result.last4_confidence = 0.95;
	}

	return result;
}
