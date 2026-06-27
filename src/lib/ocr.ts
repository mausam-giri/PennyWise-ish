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

export async function processReceipt(imageUri: string): Promise<OCRResult> {
	try {
		// Read file as base64 as required by the plugin's detectText method in version 8
		const file = await Filesystem.readFile({
			path: imageUri
		});

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: file.data as string
		});

		const result = parseOCRText(text);

		// Secure cleanup: delete temporary image after processing
		await Filesystem.deleteFile({
			path: imageUri
		}).catch(err => console.error('Error deleting temp file:', err));

		return result;
	} catch (error) {
		console.error('OCR Processing failed:', error);
		return {
			amount: { value: '', confidence: 0 },
			date_time: { value: '', confidence: 0 },
			paid_to: { value: '', confidence: 0 },
			last4: { value: '', confidence: 0 }
		};
	}
}

export function parseOCRText(text: string): OCRResult {
	const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);

	const result: OCRResult = {
		amount: { value: '', confidence: 0 },
		date_time: { value: '', confidence: 0 },
		paid_to: { value: '', confidence: 0 },
		last4: { value: '', confidence: 0 }
	};

	// 1. Amount Extraction
	const amountRegex = /(?:₹|INR|RS\.?|AMT|TOTAL)\s*([\d,]+\.?\d*)/i;
	for (const line of lines) {
		const match = line.match(amountRegex);
		if (match) {
			result.amount.value = match[1].replace(/,/g, '');
			result.amount.confidence = 0.9;
			break;
		}
	}

	// 2. Date Extraction
	const dateRegexes = [
		/(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/, // DD/MM/YYYY
		/((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{2,4})/i, // Dec 24, 2024
		/(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4})/i // 24 Dec 2024
	];

	for (const line of lines) {
		for (const regex of dateRegexes) {
			const match = line.match(regex);
			if (match) {
				result.date_time.value = match[0].replace(',', '');
				result.date_time.confidence = 0.9;
				break;
			}
		}
		if (result.date_time.value) break;
	}

	// 3. Paid To / Merchant Extraction
	const merchantKeywords = [/PAID\s+TO/i, /MERCHANT\s*:/i, /TO\s*:/i, /RECEIVER\s*:/i];
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		let keywordFound = false;
		let matchIndex = -1;
		let keywordLength = 0;

		for (const kwRegex of merchantKeywords) {
			const match = line.match(kwRegex);
			if (match) {
				keywordFound = true;
				matchIndex = match.index!;
				keywordLength = match[0].length;
				break;
			}
		}

        // Special case for "Paid to" or "Merchant" on its own line
        if (!keywordFound) {
            if (/^(PAID\s+TO|MERCHANT|RECEIVER)$/i.test(line)) {
                keywordFound = true;
                matchIndex = 0;
                keywordLength = line.length;
            }
        }

		if (keywordFound) {
			let merchant = line.substring(matchIndex + keywordLength).replace(/^[:\s-]+/, '').trim();

			if (!merchant && i + 1 < lines.length) {
				merchant = lines[i+1].trim();
			}

			if (merchant && !isNoise(merchant)) {
				result.paid_to.value = merchant.split('\n')[0];
				result.paid_to.confidence = 0.85;
				break;
			}
		}
	}

	// Fallback for Indian VPAs (UPI IDs)
	if (!result.paid_to.value) {
		const vpaRegex = /[a-zA-Z0-9.\-_]+@[a-zA-Z0-9]+/i;
		for (const line of lines) {
			const match = line.match(vpaRegex);
			if (match) {
				result.paid_to.value = match[0];
				result.paid_to.confidence = 0.7;
				break;
			}
		}
	}

	// 4. Last 4 Digits
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|DEBITED FROM)[^0-9]*(\d{4})/i;
	for (const line of lines) {
		const match = line.match(last4Regex);
		if (match) {
			result.last4.value = match[1];
			result.last4.confidence = 0.9;
			break;
		}
	}

	return result;
}

function isNoise(text: string): boolean {
	const noise = ['SUCCESS', 'SUCCESSFUL', 'COMPLETED', 'BILL', 'PAYMENT', 'TOTAL', 'AMT'];
	return noise.includes(text.toUpperCase());
}
