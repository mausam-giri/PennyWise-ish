import { CapacitorPluginMlKitTextRecognition } from '@pantrist/capacitor-plugin-ml-kit-text-recognition';
import { Filesystem } from '@capacitor/filesystem';

export interface OCRResult {
	amount: string;
	date_time: string;
	paid_to: string;
	last4: string;
	confidence: number;
}

export async function processReceipt(imageUri: string): Promise<OCRResult> {
	try {
		// Read file as base64 as required by the plugin
		const contents = await Filesystem.readFile({
			path: imageUri
		});

		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({
			base64Image: contents.data as string
		});

		const result = parseOCRText(text);

		// Secure cleanup of temporary file
		await Filesystem.deleteFile({
			path: imageUri
		}).catch((err) => console.error('Error cleaning up temp file:', err));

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
	const result: OCRResult = {
		amount: '',
		date_time: '',
		paid_to: '',
		last4: '',
		confidence: 0.9 // Default confidence for regex matching
	};

	const cleanText = text.split('\n').map(line => line.trim()).filter(line => line.length > 0).join('\n');
	const lines = cleanText.split('\n');

	// 1. Extract Amount (optimized for Indian formats)
	// Regex for Indian Currency (₹ or INR or RS followed by digits)
	const amountRegex = /(?:₹|INR|RS\.?|AMT|TOTAL)\s*(?:RS\.?)?\s*([\d,]+\.\d{2}|[\d,]+)/i;
	const amountMatch = cleanText.match(amountRegex);
	if (amountMatch) {
		result.amount = amountMatch[1].replace(/,/g, '');
	}

	// 2. Extract Date (improved for numeric and alphanumeric)
	const dateRegex = /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})|(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4})/i;
	const dateMatch = cleanText.match(dateRegex);
	if (dateMatch) {
		result.date_time = dateMatch[0];
	}

	// 3. Extract Merchant / Paid To
	// Keywords to filter out from merchant identification
	const noiseKeywords = ['SUCCESS', 'SUCCESSFUL', 'COMPLETED', 'BILL', 'PAYMENT', 'TOTAL', 'AMT', 'RS', 'INR', 'PAID', 'TO', 'MERCHANT'];

	const paidToRegex = /(?:PAID TO|MERCHANT|TO)\s*:?\s*([A-Z0-9.@][A-Z0-9\s.@]*)/i;
	const paidToMatch = cleanText.match(paidToRegex);

	if (paidToMatch) {
		let merchant = paidToMatch[1].trim().split('\n')[0];

		// Heuristic: If the matched line only contained noise, or we want to look ahead
		if (merchant === '' || noiseKeywords.includes(merchant.toUpperCase())) {
			const index = lines.findIndex((l) => l.toUpperCase().includes('PAID TO') || l.toUpperCase().includes('MERCHANT') || l.toUpperCase() === 'TO');
			if (index !== -1) {
                // Look at the next few lines for something that isn't noise
                for (let i = 1; i <= 2; i++) {
                    if (lines[index + i]) {
                        const potential = lines[index + i].trim();
                        if (!noiseKeywords.includes(potential.toUpperCase()) && !potential.match(/[\d,]+\.\d{2}/)) {
                            merchant = potential;
                            break;
                        }
                    }
                }
			}
		}

		// Filter noise words from the identified merchant name
		result.paid_to = merchant
			.split(' ')
			.filter((word) => !noiseKeywords.includes(word.toUpperCase()))
			.join(' ')
			.trim();
	}

	// Fallback for merchant: check for UPI ID (VPA)
	if (!result.paid_to) {
		const vpaRegex = /([a-zA-Z0-9.\-_]+@[a-zA-Z0-9.\-_]+)/;
		const vpaMatch = cleanText.match(vpaRegex);
		if (vpaMatch) {
			result.paid_to = vpaMatch[1];
		}
	}

	// 4. Extract Last 4 digits
	const last4Regex = /(?:X{4,}|CARD|A\/C|ACC|DEBITED FROM)[^0-9]*(\d{4})/i;
	const last4Match = cleanText.match(last4Regex);
	if (last4Match) {
		result.last4 = last4Match[1];
	}

    // Adjust confidence based on matches
    let matchCount = 0;
    if (result.amount) matchCount++;
    if (result.date_time) matchCount++;
    if (result.paid_to) matchCount++;
    result.confidence = matchCount / 3;

	return result;
}
