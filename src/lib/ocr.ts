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

export async function processReceipt(imagePath: string): Promise<OCRResult> {
	try {
		const file = await Filesystem.readFile({
			path: imagePath
		});

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: typeof file.data === 'string' ? file.data : ''
		});

		const result = parseOCRText(text);

		await Filesystem.deleteFile({
			path: imagePath
		}).catch((err) => console.error('Error deleting temp receipt:', err));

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
	const result: OCRResult = {
		amount: { value: '', confidence: 0 },
		date_time: { value: '', confidence: 0 },
		paid_to: { value: '', confidence: 0 },
		last4: { value: '', confidence: 0 }
	};

	const lines = text.split('\n').map((l) => l.trim().toUpperCase()).filter(l => l.length > 0);

	const amountRegex = /(?:₹|INR|RS\.?|DEBITED|AMT|TOTAL|PAID|AMOUNT)\s*:?\s*(?:RS\.?\s*)?([\d,]+\.?\d*)/i;
	for (const line of lines) {
		const match = line.match(amountRegex);
		if (match) {
			const val = match[1].replace(/,/g, '');
			if (val && !isNaN(parseFloat(val))) {
				result.amount = { value: val, confidence: 0.9 };
				break;
			}
		}
	}

	// Improved Date & Time Extraction
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/;
	const timeRegex = /(\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM)?)/i;
	for (const line of lines) {
		const dMatch = line.match(dateRegex);
		if (dMatch) {
			let dt = dMatch[1];
			const tMatch = line.match(timeRegex);
			if (tMatch) {
				dt += ' ' + tMatch[1];
			} else {
				// Search nearby for time if not on the same line
				// For simplicity, we just take the first time we find in the whole text if not on the same line
				const anyTimeMatch = text.match(timeRegex);
				if (anyTimeMatch) {
					dt += ' ' + anyTimeMatch[1];
				}
			}
			result.date_time = { value: dt.trim(), confidence: 0.8 };
			break;
		}
	}

	const merchantKeywords = ['PAID TO', 'MERCHANT', 'TO:', 'TRANSFER TO', 'SENT TO'];
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		for (const keyword of merchantKeywords) {
			if (line.includes(keyword)) {
				let merchant = line.replace(keyword, '').replace(':', '').trim();

				if (keyword === 'SENT TO' && line.includes('INR')) {
					merchant = '';
				}

				if ((!merchant || isNoise(merchant)) && i + 1 < lines.length) {
					merchant = lines[i+1].trim();
				}

				if (merchant && !isNoise(merchant)) {
					merchant = merchant.split('\n')[0].trim();
					merchant = merchant.split('@')[0].trim();
					result.paid_to = { value: merchant, confidence: 0.85 };
					break;
				}
			}
		}
		if (result.paid_to.value) break;
	}

	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|DEBITED FROM)[^0-9]*(\d{4})/i;
	for (const line of lines) {
		const match = line.match(last4Regex);
		if (match) {
			result.last4 = { value: match[1], confidence: 0.9 };
			break;
		}
	}

	return result;
}

function isNoise(text: string): boolean {
	const noise = ['SUCCESS', 'SUCCESSFUL', 'COMPLETED', 'BILL', 'PAYMENT', 'TOTAL', 'AMT', 'AMOUNT'];
	return noise.includes(text.toUpperCase());
}
