import { CapacitorPluginMlKitTextRecognition } from '@pantrist/capacitor-plugin-ml-kit-text-recognition';
import { Filesystem } from '@capacitor/filesystem';

export interface OCRResult {
	amount: string;
	date_time: string;
	paid_to: string;
	last4: string;
	confidence: number;
}

export async function processReceipt(imageUri: string): Promise<OCRResult> {
	try {
		// Read file into base64 because the plugin expects base64
		const file = await Filesystem.readFile({
			path: imageUri
		});

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: file.data as string
		});

		const result = parseOCRText(text);
		// Note: The plugin definitions don't show a 'confidence' field in TextDetectionResult
		// but I'll keep it in the interface as requested and default to 0
		result.confidence = 0;

		// Secure cleanup of the temporary image
		try {
			await Filesystem.deleteFile({ path: imageUri });
		} catch (e) {
			console.error('Failed to cleanup temp receipt file', e);
		}

		return result;
	} catch (error) {
		console.error('OCR processing failed', error);
		return {
			amount: '',
			date_time: '',
			paid_to: '',
			last4: '',
			confidence: 0
		};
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

	// 1. Amount Extraction (supports ₹, INR, RS., and raw numbers)
	// Look for common Indian currency patterns
	const amountRegex = /(?:₹|INR|RS\.?|TOTAL|AMT|AMOUNT)\s*:?\s*(?:₹|INR|RS\.?)?\s*([\d,]+\.?\d*)/i;
	const amountMatch = text.match(amountRegex);
	if (amountMatch) {
		result.amount = amountMatch[1].replace(/,/g, '');
	} else {
		// Fallback: look for the largest number in the text which often is the total
		const numbers = text.match(/\d+[\.,]\d{2}/g);
		if (numbers) {
			const values = numbers.map(n => parseFloat(n.replace(',', '')));
			result.amount = Math.max(...values).toString();
		}
	}

	// 2. Date Extraction (Numeric and Alphanumeric)
	// Using [ \t] instead of \s to avoid matching across lines
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})|((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[ \t]+\d{1,2},?[ \t]+\d{2,4})|(\d{1,2}[ \t]+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[ \t]+\d{2,4})/i;
	const dateMatch = text.match(dateRegex);
	if (dateMatch) {
		result.date_time = dateMatch[0].trim();
	}

	// 3. Paid To / Merchant Extraction
	// Heuristics: Look for "PAID TO", "MERCHANT", "TO", or "SUCCESSFULLY PAID TO"
	const lines = text.split('\n').map((l) => l.trim());
	const merchantKeywords = ['PAID TO', 'MERCHANT', 'TO', 'TRANSFER TO', 'PAYMENT TO'];
	const ignoreKeywords = ['SUCCESS', 'SUCCESSFUL', 'COMPLETED', 'BILL', 'PAYMENT', 'TOTAL', 'AMT'];

	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		let found = false;
		for (const keyword of merchantKeywords) {
			if (line.toUpperCase().startsWith(keyword)) {
				let merchant = line.substring(keyword.length).replace(/^[:\s]+/, '').trim();

				// If line only contained the keyword, check next line
				if (!merchant && i + 1 < lines.length) {
					merchant = lines[i + 1];
				}

				// Skip if it's just a status word
				if (merchant && !ignoreKeywords.includes(merchant.toUpperCase())) {
					// Handle VPA/UPI IDs which are common in Indian receipts
					const vpaRegex = /[a-zA-Z0-9.\-_]+@[a-zA-Z]+/g;
					const vpaMatch = merchant.match(vpaRegex);
					if (vpaMatch) {
						result.paid_to = vpaMatch[0];
					} else {
						result.paid_to = merchant.split('\n')[0].trim();
					}
					found = true;
					break;
				}
			}
		}
		if (found) break;
	}

	// Fallback for Merchant: Regex
	if (!result.paid_to) {
		const paidToRegex = /(?:PAID TO|MERCHANT|TO)\s*:?\s*([A-Z0-9.@][A-Z0-9\s.@]*)/i;
		const paidToMatch = text.match(paidToRegex);
		if (paidToMatch) {
			result.paid_to = paidToMatch[1].trim();
		}
	}

	// 4. Last 4 Digits of Card/Account
	// Common in Indian SMS/Receipts: "Debited from A/c XX1234", "Card ending in 1234"
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|DEBITED FROM)[^0-9]*(\d{4})/i;
	const last4Match = text.match(last4Regex);
	if (last4Match) {
		result.last4 = last4Match[1];
	}

	return result;
}
