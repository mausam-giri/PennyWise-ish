import { CapacitorPluginMlKitTextRecognition } from '@pantrist/capacitor-plugin-ml-kit-text-recognition';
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
		const file = await Filesystem.readFile({ path: imagePath });
		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: file.data as string
		});
		const result = parseOCRText(text);

		// Secure cleanup
		await Filesystem.deleteFile({ path: imagePath }).catch(() => {});

		return result;
	} catch (error) {
		console.error('OCR Processing failed:', error);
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
	const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
	const result: OCRResult = {
		amount: '',
		date_time: '',
		paid_to: '',
		last4: '',
		confidence: 0.7 // Default confidence for successful parsing
	};

	let foundCount = 0;

	// 1. Amount Extraction (Indian Currency)
	const amountRegex = /(?:₹|INR|RS\.?|AMT|TOTAL)\s*([\d,]+\.?\d*)/i;
	const amountMatch = text.match(amountRegex);
	if (amountMatch) {
		result.amount = amountMatch[1].replace(/,/g, '');
		foundCount++;
	}

	// 2. Date Extraction (Optimized for Indian formats)
	// Using [ \t]+ to prevent greedy cross-line matches
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4}(?:[ \t]+\d{1,2}:\d{2}(?::\d{2})?(?:[ \t]?[AP]M)?)?)/i;
	const dateMatch = text.match(dateRegex);
	if (dateMatch) {
		result.date_time = dateMatch[1];
		foundCount++;
	}

	// 3. Merchant / Paid To Extraction
	const merchantKeywords = [/^PAID TO/i, /^MERCHANT/i, /^TO$/i, /^TRANSFER TO/i, /^TO\s*:/i];
	const noiseWords = ['SUCCESS', 'SUCCESSFUL', 'COMPLETED', 'BILL', 'PAYMENT', 'TOTAL', 'AMT'];

	for (let i = 0; i < lines.length; i++) {
		const line = lines[i].trim();
		const keywordMatch = merchantKeywords.some((regex) => regex.test(line));

		if (keywordMatch) {
			let merchantName = '';
			// Remove the keyword from the line to see if name is on the same line
			const kw = merchantKeywords.find(r => r.test(line))!;
			const afterKeyword = line.replace(kw, '').replace(/^[:\s-]+/, '').trim();

			if (afterKeyword && !noiseWords.includes(afterKeyword.toUpperCase())) {
				merchantName = afterKeyword;
			} else {
				// Look ahead for up to 2 lines to skip noise
				for (let j = 1; j <= 2 && i + j < lines.length; j++) {
					const nextLine = lines[i + j];
					if (!noiseWords.includes(nextLine.toUpperCase()) && !nextLine.match(/₹|INR|RS\.?|AMT|TOTAL/i)) {
						merchantName = nextLine;
						break;
					}
				}
			}

			if (merchantName) {
				result.paid_to = merchantName.split('\n')[0].trim().toUpperCase();
				foundCount++;
				break;
			}
		}
	}

	// Fallback for Bank SMS format
	if (!result.paid_to) {
		const smsRegex = /SPENT ON .* AT\s+([A-Z0-9\s.*&]+?)(?:\s+ON\s+|$)/i;
		const smsMatch = text.match(smsRegex);
		if (smsMatch) {
			result.paid_to = smsMatch[1].trim().toUpperCase();
			foundCount++;
		}
	}

	// 4. Last 4 Digits
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|DEBITED FROM)[^0-9]*(\d{4})/i;
	const last4Match = text.match(last4Regex);
	if (last4Match) {
		result.last4 = last4Match[1];
		foundCount++;
	}

	result.confidence = foundCount / 4;

	return result;
}
