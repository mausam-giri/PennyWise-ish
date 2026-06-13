import { CapacitorPluginMlKitTextRecognition } from '@pantrist/capacitor-plugin-ml-kit-text-recognition';
import { Filesystem } from '@capacitor/filesystem';
import { deleteReceipt } from '$lib/storage';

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
		const contents = await Filesystem.readFile({
			path: imagePath
		});

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: contents.data as string
		});

		return parseOCRText(text);
	} finally {
		// Secure cleanup: always delete the temp file after processing
		await deleteReceipt(imagePath);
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

	// Amount: ₹, INR, RS, etc.
	const amountRegex = /(?:₹|INR|RS\.?|AMT|AMOUNT|DEBITED|SENT)\s*:?\s*(?:₹|INR|RS\.?)?\s*([\d,]+\.?\d*)/i;
	const amountMatch = text.match(amountRegex);
	if (amountMatch) {
		result.amount = {
			value: amountMatch[1].replace(/,/g, ''),
			confidence: 0.95
		};
	}

	// Date: DD-MM-YYYY, etc.
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4}(?:\s+\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM)?)?)/i;
	const dateMatch = text.match(dateRegex);
	if (dateMatch) {
		result.date_time = {
			value: dateMatch[1],
			confidence: 0.9
		};
	}

	// Merchant name heuristics
	const merchantKeywords = ['PAID TO', 'MERCHANT', 'TO', 'RECEIVER'];
    const noiseRegex = /^(SUCCESS|SUCCESSFUL|COMPLETED|PAYMENT|BILL|PENDING|TRANSACTION SUCCESSFUL)$/i;
	let merchant = '';

	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		const match = line.match(new RegExp(`(?:${merchantKeywords.join('|')})\\s*:?\\s*(.*)`, 'i'));

		if (match) {
			merchant = match[1].trim();
            let j = i;
			while ((!merchant || noiseRegex.test(merchant)) && j + 1 < lines.length) {
				j++;
				merchant = lines[j].trim();
			}
			break;
		}
	}

	// Fallback to VPA if no merchant found yet
	if (!merchant || noiseRegex.test(merchant)) {
		const vpaRegex = /([a-zA-Z0-9.\-_]+@[a-zA-Z0-9]+)/;
		const vpaMatch = text.match(vpaRegex);
		if (vpaMatch) {
			merchant = vpaMatch[1];
		}
	}

	if (merchant) {
		merchant = merchant.replace(/\b(SUCCESS|SUCCESSFUL|COMPLETED|PENDING|PAYMENT|BILL)\b/gi, '').trim();
		result.paid_to = {
			value: merchant,
			confidence: 0.85
		};
	}

	// Last 4 digits
	const last4Regex = /(?:CARD|A\/C|ACC|REF|UPI|BANK|DEBITED FROM)\s*:?\s*(?:X+|[*]+)?\s*(\d{4,})/gi;
	let last4Match;
    let lastMatch;
    while ((last4Match = last4Regex.exec(text)) !== null) {
        lastMatch = last4Match[1];
        // If we find an A/C or ACC, we prioritize it
        if (last4Match[0].match(/A\/C|ACC|DEBITED FROM/i)) {
            break;
        }
    }

	if (lastMatch) {
		result.last4 = {
			value: lastMatch.slice(-4),
			confidence: 0.8
		};
	}

	return result;
}
