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

		const result = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: file.data as string
		});

		const parsed = parseOCRText(result.text, result.blocks);

		// Secure cleanup: delete the processed image
		await deleteReceipt(imagePath);

		return parsed;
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

async function deleteReceipt(path: string) {
	try {
		await Filesystem.deleteFile({
			path: path
		});
	} catch (e) {
		console.warn('Failed to delete temporary receipt file:', e);
	}
}

export function parseOCRText(text: string, blocks: any[] = []): OCRResult {
	const result: OCRResult = {
		amount: { value: '', confidence: 0 },
		date_time: { value: '', confidence: 0 },
		paid_to: { value: '', confidence: 0 },
		last4: { value: '', confidence: 0 }
	};

	// Helper to find confidence for a match
	const findConfidence = (matchText: string) => {
		for (const block of blocks) {
			if (block.text.includes(matchText)) return block.confidence || 0.8;
			for (const line of block.lines || []) {
				if (line.text.includes(matchText)) return line.confidence || 0.8;
			}
		}
		return 0.5; // Default if not found in blocks
	};

	// Robust regex for Indian Currency
	const amountRegex = /(?:₹|INR|RS\.?|TOTAL|AMT|AMOUNT)[:\s]*([\d,]+\.?\d*)/i;
	const amountMatch = text.match(amountRegex);
	if (amountMatch) {
		result.amount.value = amountMatch[1].replace(/,/g, '');
		result.amount.confidence = findConfidence(amountMatch[0]);
	}

	// UPI specific patterns
	if (!result.amount.value) {
		const upiAmountRegex = /₹\s*([\d,]+\.?\d*)/;
		const upiMatch = text.match(upiAmountRegex);
		if (upiMatch) {
			result.amount.value = upiMatch[1].replace(/,/g, '');
			result.amount.confidence = findConfidence(upiMatch[0]);
		}
	}

	// Regex for Date
	const dateRegex = /(\d{1,2}\s(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s\d{2,4})|(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/i;
	const dateMatch = text.match(dateRegex);
	if (dateMatch) {
		result.date_time.value = dateMatch[0];
		result.date_time.confidence = findConfidence(dateMatch[0]);
	}

	// Heuristics for "Paid to" or Merchant
	const paidToRegex = /(?:PAID TO|MERCHANT|TO:?|TRANSFER TO|VPA|UPI ID)[:\s]*([A-Z0-9\.\s&]+)/i;
	const paidToMatch = text.match(paidToRegex);
	if (paidToMatch) {
		result.paid_to.value = paidToMatch[1].trim().split('\n')[0];
		result.paid_to.confidence = findConfidence(paidToMatch[0]);
	}

	// Last 4 digits
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|BANK|ENDING IN)\s*(\d{4})/i;
	const last4Match = text.match(last4Regex);
	if (last4Match) {
		result.last4.value = last4Match[1];
		result.last4.confidence = findConfidence(last4Match[0]);
	}

	return result;
}
