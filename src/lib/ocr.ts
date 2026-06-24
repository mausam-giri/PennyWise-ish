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
		// Read file as base64 as required by the plugin
		const file = await Filesystem.readFile({
			path: uri
		});

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: file.data as string
		});

		const result = parseOCRText(text);

		// Secure cleanup: delete the processed image
		try {
			await Filesystem.deleteFile({
				path: uri
			});
		} catch (e) {
			console.error('Failed to delete temp receipt image:', e);
		}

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
	const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
	const result: OCRResult = {
		amount: { value: '', confidence: 0 },
		date_time: { value: '', confidence: 0 },
		paid_to: { value: '', confidence: 0 },
		last4: { value: '', confidence: 0 }
	};

	// 1. Extract Amount
	const amountRegex = /(?:₹|INR|RS\.?|TOTAL|AMT)\s*:?\s*([\d,]+\.?\d*)/i;
	const amountMatch = text.match(amountRegex);
	if (amountMatch) {
		result.amount = {
			value: amountMatch[1].replace(/,/g, ''),
			confidence: 0.9
		};
	}

	// 2. Extract Date and Time
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/;
	const timeRegex = /(\d{1,2}:\d{2}(?::\d{2})?\s?(?:AM|PM)?)/i;

	const dateMatch = text.match(dateRegex);
	const timeMatch = text.match(timeRegex);

	let dateTimeStr = '';
	if (dateMatch) dateTimeStr += dateMatch[1];
	if (timeMatch) dateTimeStr += (dateTimeStr ? ' ' : '') + timeMatch[1];

	if (dateTimeStr) {
		result.date_time = {
			value: dateTimeStr,
			confidence: 0.85
		};
	}

	// 3. Extract Merchant (Paid To)
	const merchantKeywords = ['PAID TO', 'MERCHANT', 'TO', 'BILLER'];
	const blacklistedKeywords = ['SUCCESS', 'SUCCESSFUL', 'COMPLETED', 'BILL', 'PAYMENT', 'TOTAL', 'AMT'];
	const vpaRegex = /[A-Z0-9.\-_]+@[A-Z]+/i;

	for (let i = 0; i < lines.length; i++) {
		const line = lines[i].toUpperCase();
		const foundKeyword = merchantKeywords.find(k => line.includes(k));

		if (foundKeyword) {
			let candidates: string[] = [];
			const parts = lines[i].split(new RegExp(foundKeyword, 'i'));

			if (parts[1] && parts[1].trim()) {
				candidates.push(parts[1].trim());
			}

			// Always look at next 2 lines as potential candidates
			if (lines[i + 1]) candidates.push(lines[i + 1].trim());
			if (lines[i + 2]) candidates.push(lines[i + 2].trim());

			for (let candidate of candidates) {
				candidate = candidate.replace(/^[:\-\s]+/, '').trim();
				if (!candidate) continue;
				if (blacklistedKeywords.some(bk => candidate.toUpperCase() === bk || candidate.toUpperCase().startsWith(bk + ' '))) continue;

				// Check if candidate contains a VPA
				const vpaMatch = candidate.match(vpaRegex);
				if (vpaMatch) {
					result.paid_to = { value: vpaMatch[0], confidence: 0.95 };
					break;
				}

				// If we don't have a merchant yet, this is a good candidate
				if (!result.paid_to.value) {
					result.paid_to = { value: candidate, confidence: 0.8 };
				}
			}

			if (result.paid_to.value) break;
		}
	}

	// Fallback for Merchant: Look for UPI IDs (VPA) anywhere if not found
	if (!result.paid_to.value) {
		const vpaMatch = text.match(vpaRegex);
		if (vpaMatch) {
			result.paid_to = { value: vpaMatch[0], confidence: 0.9 };
		}
	}

	// 4. Extract Last 4 Digits
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|DEBITED FROM)[^0-9]*(\d{4})/i;
	const last4Match = text.match(last4Regex);
	if (last4Match) {
		result.last4 = {
			value: last4Match[1],
			confidence: 0.9
		};
	}

	return result;
}
