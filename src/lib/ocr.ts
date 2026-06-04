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
		const file = await Filesystem.readFile({
			path: uri
		});

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: file.data as string
		});

		const result = parseOCRText(text);

		// Secure cleanup
		await Filesystem.deleteFile({
			path: uri
		}).catch((err) => console.error('Failed to cleanup temp receipt', err));

		return result;
	} catch (error) {
		console.error('OCR Processing failed', error);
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

	const lines = text.split('\n');

	// Improved Regex for Indian Currency (₹ or INR or RS followed by digits)
	// Optimized for payment apps like GPay/PhonePe
	const amountRegex = /(?:₹|INR|RS\.?|TOTAL|PAID|DEBITED)\s*(?:RS\.?)?\s*([\d,]+\.?\d*)/i;
	const amountMatch = text.match(amountRegex);
	if (amountMatch) {
		result.amount.value = amountMatch[1].replace(/,/g, '');
		result.amount.confidence = 0.9;
	}

	// Regex for Date (DD-MM-YYYY, DD/MM/YY, etc.)
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/;
	const dateMatch = text.match(dateRegex);
	if (dateMatch) {
		result.date_time.value = dateMatch[1];
		result.date_time.confidence = 0.9;
	}

	// Heuristics for "Paid to" or Merchant
	// Often follows "PAID TO", "TO", or is at the top in GPay
	const paidToRegex = /(?:PAID TO|TO:?|MERCHANT|BENEFICIARY)\s*([A-Z0-9.@][A-Z0-9\s.@]*)/i;
	const paidToMatch = text.match(paidToRegex);
	if (paidToMatch) {
		result.paid_to.value = paidToMatch[1].trim();
		result.paid_to.confidence = 0.8;
	} else if (lines.length > 0) {
		// Fallback: often the first or second line is the merchant name in a screenshot
		const potentialMerchant = lines[0].trim();
		if (potentialMerchant && potentialMerchant.length > 2 && !amountRegex.test(potentialMerchant)) {
			result.paid_to.value = potentialMerchant;
			result.paid_to.confidence = 0.5;
		}
	}

	// Last 4 digits of card/account
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|ACCOUNT|XX)\s*(\d{4})/i;
	const last4Match = text.match(last4Regex);
	if (last4Match) {
		result.last4.value = last4Match[1];
		result.last4.confidence = 0.9;
	}

	return result;
}
