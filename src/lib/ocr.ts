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
		// Read file as base64 for OCR
		const file = await Filesystem.readFile({
			path: uri
		});

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: file.data as string
		});

		const result = parseOCRText(text);

		// Secure cleanup
		await Filesystem.deleteFile({ path: uri }).catch(() => {});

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

	// Normalize text
	const lines = text.split('\n').map((l) => l.trim().toUpperCase());
	const fullText = lines.join(' ');

	// 1. Amount Extraction (INR / ₹)
	// Matches: ₹ 1,234.56, INR 500, Rs. 100
	const amountRegex = /(?:(?:₹|INR|RS\.?|TOTAL|AMT)\s*)([\d,]+\.\d{2}|[\d,]+)/i;
	const amountMatch = fullText.match(amountRegex);
	if (amountMatch) {
		result.amount.value = amountMatch[1].replace(/,/g, '');
		result.amount.confidence = 0.9;
	}

	// 2. Date Extraction
	// Matches: DD-MM-YYYY, DD/MM/YY, DD MMM YYYY
	const dateRegex = /(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})|(\d{1,2})\s+(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\s+(\d{2,4})/i;
	const dateMatch = fullText.match(dateRegex);
	if (dateMatch) {
		let d = dateMatch[1] || dateMatch[4];
		let m = dateMatch[2] || dateMatch[5];
		let y = dateMatch[3] || dateMatch[6];

		if (d && m && y) {
			// Normalize to YYYY-MM-DD
			if (y.length === 2) y = '20' + y;
			if (d.length === 1) d = '0' + d;

			// Handle month names
			const months: { [key: string]: string } = {
				JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06',
				JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12'
			};
			if (isNaN(Number(m))) {
				m = months[m.toUpperCase()];
			} else if (m.length === 1) {
				m = '0' + m;
			}

			result.date_time.value = `${y}-${m}-${d}`;
			result.date_time.confidence = 0.85;
		}
	}

	// 3. Paid To / Merchant
	// Heuristics: Usually at the top, or after "PAID TO", "TO", "MERCHANT"
	const merchantKeywords = ['PAID TO', 'MERCHANT', 'TO', 'TRANSFER TO', 'PAYEE'];
	for (const kw of merchantKeywords) {
		const idx = fullText.indexOf(kw);
		if (idx !== -1) {
			const afterKw = fullText.substring(idx + kw.length).trim();
			const words = afterKw.split(' ').slice(0, 3).join(' '); // Take next 3 words
			if (words) {
				result.paid_to.value = words;
				result.paid_to.confidence = 0.7;
				break;
			}
		}
	}

	// Fallback for Paid To: first line if it's not a generic header
	if (!result.paid_to.value && lines.length > 0) {
		const firstLine = lines[0];
		if (!firstLine.includes('RECEIPT') && !firstLine.includes('PAYMENT')) {
			result.paid_to.value = firstLine;
			result.paid_to.confidence = 0.5;
		}
	}

	// 4. Last 4 Digits
	// Matches: XXXX 1234, A/C 1234, CARD 1234
	const last4Regex = /(?:X{2,}|CARD|A\/C|ACC|ACCOUNT)\s*(\d{4})/i;
	const last4Match = fullText.match(last4Regex);
	if (last4Match) {
		result.last4.value = last4Match[1];
		result.last4.confidence = 0.9;
	}

	return result;
}
