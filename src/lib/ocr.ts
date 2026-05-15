import { CapacitorPluginMlKitTextRecognition } from '@pantrist/capacitor-plugin-ml-kit-text-recognition';
import { Filesystem } from '@capacitor/filesystem';

export interface OCRField {
	value: string;
	confidence: number;
}

export interface OCRResult {
	amount: OCRField;
	date_time: OCRField;
	paid_to: OCRField;
	last4: OCRField;
}

export async function processReceipt(filePath: string, cleanup = true): Promise<OCRResult> {
	try {
		let base64Image: string;

		if (filePath.toLowerCase().endsWith('.pdf')) {
			// PDF handling: For on-device MVP, we'd ideally use a native PDF to Image converter.
			// Since we're in a PWA/Capacitor context, we'll log a warning and skip for now
			// or use a placeholder if we can't easily convert PDF to Image on-device without heavy libs.
			// The user requested PDF support, but ML Kit Text Recognition only supports images.
			throw new Error('PDF to Image conversion not implemented for on-device OCR');
		} else {
			// Read file as base64 as required by the plugin
			const file = await Filesystem.readFile({
				path: filePath
			});
			base64Image = file.data as string;
		}

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image
		});
		const result = parseOCRText(text);
		return result;
	} finally {
		if (cleanup) {
			try {
				await Filesystem.deleteFile({ path: filePath });
			} catch (e) {
				console.error('Failed to cleanup OCR temp file', e);
			}
		}
	}
}

export function parseOCRText(text: string): OCRResult {
	const result: OCRResult = {
		amount: { value: '', confidence: 0 },
		date_time: { value: '', confidence: 0 },
		paid_to: { value: '', confidence: 0 },
		last4: { value: '', confidence: 0 }
	};

	// Regex for Indian Currency (₹ or INR or RS. followed by digits)
	// Optimized for common Indian payment app formats
	const amountRegex = /(?:₹|INR|RS\.?|TOTAL|AMOUNT PAID|PAID)\s*(?:[:\s])?\s*([\d,]+\.?\d*)/i;
	const amountMatch = text.match(amountRegex);
	if (amountMatch) {
		result.amount.value = amountMatch[1].replace(/,/g, '');
		// Calculate confidence based on whether it was a clear match like ₹ or INR
		result.amount.confidence = amountMatch[0].match(/₹|INR|RS/i) ? 0.95 : 0.8;
	}

	// Regex for Date (DD-MM-YYYY, DD/MM/YY, etc.)
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})|(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4})/i;
	const dateMatch = text.match(dateRegex);
	if (dateMatch) {
		result.date_time.value = dateMatch[0];
		result.date_time.confidence = 0.9;
	}

	// Heuristics for "Paid to" or Merchant
	// UPI/GPay/PhonePe specific patterns
	const paidToRegex = /(?:PAID TO|MERCHANT|TO:?|TRANSFER TO|SENDING TO)\s*([A-Z0-9\s.]+)/i;
	const paidToMatch = text.match(paidToRegex);
	if (paidToMatch) {
		result.paid_to.value = paidToMatch[1].trim();
		// Boost confidence if explicit keywords were used
		result.paid_to.confidence = paidToMatch[0].match(/PAID TO|MERCHANT/i) ? 0.9 : 0.7;
	}

	// Last 4 digits of card/account
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|REF|ID)\s*(?:[:\s])?\s*(\d{4})/i;
	const last4Match = text.match(last4Regex);
	if (last4Match) {
		result.last4.value = last4Match[1];
		result.last4.confidence = 0.85;
	}

	return result;
}
