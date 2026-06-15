import { CapacitorPluginMlKitTextRecognition } from '@pantrist/capacitor-plugin-ml-kit-text-recognition';
import { Filesystem } from '@capacitor/filesystem';
import { deleteReceipt } from './storage';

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
		// Read file as base64 for ML Kit
		const file = await Filesystem.readFile({ path: uri });
		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: file.data as string
		});

		const result = parseOCRText(text);

		// Secure cleanup
		await deleteReceipt(uri);

		return result;
	} catch (error) {
		console.error('OCR Processing error:', error);
		return getEmptyResult();
	}
}

function getEmptyResult(): OCRResult {
	return {
		amount: { value: '', confidence: 0 },
		date_time: { value: '', confidence: 0 },
		paid_to: { value: '', confidence: 0 },
		last4: { value: '', confidence: 0 }
	};
}

export function parseOCRText(text: string): OCRResult {
	const result = getEmptyResult();
	const lines = text.split('\n').map((l) => l.trim().toUpperCase());

	// 1. Amount Extraction (₹, INR, RS, etc.)
	const amountRegex = /(?:₹|INR|RS\.?|TOTAL|AMT)\s*[:=]?\s*([\d,]+\.?\d*)/i;
	const amountMatch = text.match(amountRegex);
	if (amountMatch) {
		result.amount.value = amountMatch[1].replace(/,/g, '');
		result.amount.confidence = 0.9;
	}

	// 2. Date/Time Extraction
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/;
	const dateMatch = text.match(dateRegex);
	if (dateMatch) {
		result.date_time.value = dateMatch[1];
		result.date_time.confidence = 0.9;
	}

	// 3. Paid To / Merchant Extraction

	// Fallback for Indian VPAs (UPI IDs) - check this early as it is very specific
	const vpaRegex = /[a-zA-Z0-9.\-_]+@[a-zA-Z]{2,}/;
	const vpaMatch = text.match(vpaRegex);
	if (vpaMatch) {
		result.paid_to.value = vpaMatch[0];
		result.paid_to.confidence = 0.8;
	}

	if (!result.paid_to.value) {
		const paidToKeywords = [
			{ key: 'PAID TO', exact: false },
			{ key: 'MERCHANT:', exact: false },
			{ key: 'MERCHANT ', exact: false },
			{ key: 'TO:', exact: true },
			{ key: 'TRANSFER TO', exact: false }
		];

		for (let i = 0; i < lines.length; i++) {
			const line = lines[i];
			for (const kw of paidToKeywords) {
				if (line.includes(kw.key)) {
					let merchant = line.split(kw.key)[1].trim();
					merchant = merchant.replace(/^[:\s-]+/, '').trim();

					if (!merchant && i + 1 < lines.length) {
						merchant = lines[i + 1];
					}

					if (merchant) {
						const noise = ['SUCCESS', 'SUCCESSFUL', 'COMPLETED', 'BILL', 'PAYMENT', 'TOTAL', 'AMT'];
						const cleanMerchant = merchant
							.split('\n')[0]
							.replace(new RegExp(`\\b(${noise.join('|')})\\b`, 'gi'), '')
							.replace(/^[:\s-]+/, '')
							.trim();

						if (cleanMerchant && cleanMerchant.length > 2) {
							result.paid_to.value = cleanMerchant;
							result.paid_to.confidence = 0.7;
							break;
						}
					}
				}
			}
			if (result.paid_to.value) break;
		}
	}

	// 4. Last 4 Digits Extraction
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|DEBITED FROM|FROM)\s*[:\s-]*\s*[A-Z]*\s*(\d{4})\b/i;
	const last4Match = text.match(last4Regex);
	if (last4Match) {
		result.last4.value = last4Match[1];
		result.last4.confidence = 0.8;
	}

	return result;
}
