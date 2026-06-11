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

export async function processReceipt(uri: string): Promise<OCRResult> {
	try {
		// Read file as Base64 for ML Kit plugin
		const file = await Filesystem.readFile({ path: uri });
		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: file.data as string
		});

		const result = parseOCRText(text);

		// Secure cleanup: delete the processed image
		await Filesystem.deleteFile({ path: uri }).catch(() => {});

		return result;
	} catch (error) {
		console.error('OCR Processing Error:', error);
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

	const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

	// 1. Amount Extraction (Indian Formats: ₹, INR, RS, etc.)
	// Look for DEBITED, PAID, AMOUNT keywords or currency symbols
	const amountRegex = /(?:DEBITED|PAID|RS\.?|INR|₹)\s*[:\s]*([\d,]+\.?\d{0,2})/i;
	for (const line of lines) {
		const match = line.match(amountRegex);
		if (match && match[1] && !match[1].startsWith('0')) {
			const val = match[1].replace(/,/g, '');
			if (parseFloat(val) > 0) {
				result.amount = { value: val, confidence: 0.9 };
				break;
			}
		}
	}

	// 2. Date Extraction (DD-MM-YYYY, DD/MM/YY, etc.)
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/;
	for (const line of lines) {
		const match = line.match(dateRegex);
		if (match) {
			result.date_time = { value: match[1], confidence: 0.9 };
			break;
		}
	}

	// 3. Paid To / Merchant Extraction
	// Heuristics: Look for "PAID TO", "MERCHANT", "TO:", or UPI IDs (VPA)
	const paidToKeywords = /(?:PAID TO|MERCHANT|TO)\s*[:\s]*([A-Z0-9.@][A-Z0-9\s.@]*)/i;
	const exactPaidToKeywords = /^(?:PAID TO|MERCHANT|TO)$/i;
	const upiRegex = /([a-zA-Z0-9.\-_]+@[a-zA-Z]+)/;

	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];

		// Priority 1: Exact keyword match on its own line
		if (exactPaidToKeywords.test(line) && i + 1 < lines.length) {
			const nextLine = lines[i+1].trim();
			if (nextLine.length > 2 && !/^(RS|INR|DEBITED|PAID|COMPLETED|SUCCESS|SUCCESSFUL)$/i.test(nextLine) && !upiRegex.test(nextLine)) {
				result.paid_to = { value: nextLine, confidence: 0.9 };
				break;
			}
		}

		// Priority 2: Inline keyword match
		const keywordMatch = line.match(paidToKeywords);
		if (keywordMatch) {
			const name = keywordMatch[1] ? keywordMatch[1].trim() : '';
			if (name.length > 2 && !/^(RS|INR|DEBITED|PAID|COMPLETED|SUCCESS|SUCCESSFUL)$/i.test(name)) {
				result.paid_to = { value: name, confidence: 0.8 };
				break;
			}
		}
	}

	if (!result.paid_to.value) {
		for (const line of lines) {
			const upiMatch = line.match(upiRegex);
			if (upiMatch) {
				result.paid_to = { value: upiMatch[1], confidence: 0.7 };
				break;
			}
		}
	}

	// 4. Last 4 digits (Card/Account)
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|ENDING IN)\s*[:\s]*(\d{4})/i;
	for (const line of lines) {
		const match = line.match(last4Regex);
		if (match) {
			result.last4 = { value: match[1], confidence: 0.9 };
			break;
		}
	}

	return result;
}
