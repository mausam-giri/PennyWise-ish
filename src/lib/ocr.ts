import { TextRecognition } from '@pantrist/capacitor-plugin-ml-kit-text-recognition';
import { Filesystem } from '@capacitor/filesystem';

export interface OCRResult {
	amount: string;
	date_time: string;
	paid_to: string;
	last4: string;
	confidence: number;
}

export async function processReceipt(imagePath: string): Promise<OCRResult> {
	try {
		const { text } = await TextRecognition.detectText({ path: imagePath });
		const result = parseOCRText(text);
		return result;
	} finally {
		// Mandatory secure cleanup: delete processed image
		try {
			await Filesystem.deleteFile({ path: imagePath });
		} catch (e) {
			console.error('Failed to cleanup receipt image:', e);
		}
	}
}

export function parseOCRText(text: string): OCRResult {
	const result: OCRResult = {
		amount: '',
		date_time: '',
		paid_to: '',
		last4: '',
		confidence: 0
	};

	let scores = {
		amount: 0,
		date_time: 0,
		paid_to: 0,
		last4: 0
	};

	// 1. Amount Extraction (₹, INR, RS. followed by digits, or UPI/GPay specific patterns)
	const amountRegexes = [
		/(?:₹|INR|RS\.?)\s*([\d,]+\.?\d*)/i,
		/Paid\s+(?:to\s+)?(?:₹|INR|RS\.?)\s*([\d,]+\.?\d*)/i,
		/Total\s+(?:Amount)?[:\s]*(?:₹|INR|RS\.?)\s*([\d,]+\.?\d*)/i,
		/(?:^|\s)([\d,]+\.\d{2})(?:\s|$)/m // Just a decimal number at end of line
	];

	for (const regex of amountRegexes) {
		const match = text.match(regex);
		if (match) {
			result.amount = match[1].replace(/,/g, '');
			scores.amount = 0.9;
			break;
		}
	}

	// 2. Date Extraction (DD-MM-YYYY, DD/MM/YY, or relative formats)
	const dateRegexes = [
		/(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/,
		/(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{2,4})/i,
		/Date[:\s]*(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/i
	];

	for (const regex of dateRegexes) {
		const match = text.match(regex);
		if (match) {
			result.date_time = match[1];
			scores.date_time = 0.8;
			break;
		}
	}

	// 3. Paid To / Merchant (Heuristics for Indian apps)
	const paidToRegexes = [
		/(?:PAID TO|MERCHANT|TO:?)\s*([A-Z0-9\.\s&]+)/i,
		/(?:Transfer to|Sent to)\s*([A-Z0-9\.\s&]+)/i,
		/([A-Z0-9\.\s&]+)\s+has\s+received/i, // "Merchant Name has received..."
		/UPI\s+ID[:\s]*([^\s]+)/i // Often contains merchant info
	];

	for (const regex of paidToRegexes) {
		const match = text.match(regex);
		if (match && match[1].trim().length > 2) {
			result.paid_to = match[1].trim().split('\n')[0]; // Take first line only
			scores.paid_to = 0.7;
			break;
		}
	}

	// 4. Last 4 Digits (Card, Account, or UPI linked bank)
	const last4Regexes = [
		/(?:X{4,}|CARD|A\/C|ACC|BANK)\s*(\d{4})/i,
		/(?:[X\*]{4,})(\d{4})/i,
		/ending\s+in\s+(\d{4})/i
	];

	for (const regex of last4Regexes) {
		const match = text.match(regex);
		if (match) {
			result.last4 = match[1];
			scores.last4 = 0.9;
			break;
		}
	}

	// Calculate overall confidence score
	const foundFields = Object.values(scores).filter(s => s > 0).length;
	result.confidence = foundFields > 0 ? (Object.values(scores).reduce((a, b) => a + b, 0) / foundFields) : 0;

	return result;
}
