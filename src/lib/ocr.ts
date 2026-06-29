import { CapacitorPluginMlKitTextRecognition } from '@pantrist/capacitor-plugin-ml-kit-text-recognition';
import { Filesystem } from '@capacitor/filesystem';

export interface OCRResult {
	amount: string;
	date_time: string;
	paid_to: string;
	last4: string;
}

export async function processReceipt(imagePath: string): Promise<OCRResult> {
	// Read the file as base64
	const contents = await Filesystem.readFile({
		path: imagePath
	});

	const base64Image = contents.data as string;

	const { text } = await CapacitorPluginMlKitTextRecognition.detectText({ base64Image });

	// Secure cleanup: delete the temporary file after processing
	try {
		await Filesystem.deleteFile({
			path: imagePath
		});
	} catch (e) {
		console.warn('Failed to delete temporary receipt file:', e);
	}

	return parseOCRText(text);
}

export function parseOCRText(text: string): OCRResult {
	const result: OCRResult = {
		amount: '',
		date_time: '',
		paid_to: '',
		last4: ''
	};

	// Cleanup text: remove extra spaces and standardize
	const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
	const cleanText = lines.join('\n');

	// 1. Amount Extraction
	// Optimized for Indian context: ₹, INR, RS, Rs.
	const amountRegex = /(?:₹|INR|RS\.?|AMOUNT:?)\s*([\d,]+\.?\d*)/i;
	const amountMatch = cleanText.match(amountRegex);
	if (amountMatch) {
		result.amount = amountMatch[1].replace(/,/g, '');
	} else {
		// Fallback: look for just a currency symbol and number if not matched by above
		const simpleAmountRegex = /(?:₹|INR)\s*([\d,]+\.?\d*)/i;
		const simpleMatch = cleanText.match(simpleAmountRegex);
		if (simpleMatch) {
			result.amount = simpleMatch[1].replace(/,/g, '');
		}
	}

	// 2. Date Extraction
	// Handles DD-MM-YYYY, DD/MM/YY, and DD MMM YYYY (e.g. 25 Dec 2024)
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})|(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4})/i;
	const dateMatch = cleanText.match(dateRegex);
	if (dateMatch) {
		result.date_time = dateMatch[0];
	}

	// 3. Paid To / Merchant Extraction
	// Keywords: PAID TO, MERCHANT, TO:
	const paidToKeywords = [/PAID TO/i, /MERCHANT/i, /TO:?/i];
	for (const keyword of paidToKeywords) {
		const match = cleanText.match(new RegExp(`${keyword.source}\\s*:?\\s*(.*)`, 'i'));
		if (match && match[1]) {
			let merchant = match[1].split('\n')[0].trim();
			// Clean up common noise
			merchant = merchant.replace(/SUCCESS.*|COMPLETED.*/i, '').trim();
			if (merchant) {
				result.paid_to = merchant;
				break;
			}
		}
	}

	// 4. Last 4 digits
	// Keywords: XXXX, CARD, A/C, ACC, DEBITED FROM
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|DEBITED FROM)[^0-9]*(\d{4})/i;
	const last4Match = cleanText.match(last4Regex);
	if (last4Match) {
		result.last4 = last4Match[1];
	}

	return result;
}
