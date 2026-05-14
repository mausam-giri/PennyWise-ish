import { CapacitorPluginMlKitTextRecognition } from '@pantrist/capacitor-plugin-ml-kit-text-recognition';

export interface OCRResult {
	amount: string;
	date_time: string;
	paid_to: string;
	last4: string;
	confidence?: number;
}

export async function processReceipt(base64Image: string): Promise<OCRResult> {
	try {
		const { text } = await CapacitorPluginMlKitTextRecognition.detectText({ base64Image });
		return parseOCRText(text);
	} catch (error) {
		console.error('OCR Error:', error);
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
		confidence: 0.5 // Default baseline
	};

	// Clean up text for better matching (normalize whitespace)
	const cleanText = text.replace(/\s+/g, ' ');

	// 1. Amount: GPay, PhonePe, Paytm, etc.
	// Looks for ₹, INR, RS followed by numbers.
	// Often matches things like "₹ 500.00" or "INR 1,234"
	const amountRegex = /(?:₹|INR|RS\.?|Total Amount|AmountPaid)\s*([\d,]+\.?\d*)/i;
	const amountMatch = cleanText.match(amountRegex);
	if (amountMatch) {
		result.amount = amountMatch[1].replace(/,/g, '');
		result.confidence! += 0.1;
	} else {
		// Fallback for just digits that look like an amount at the end of a line or large font
		const fallbackAmountRegex = /(?:^|\s)(\d{1,6}\.\d{2})(?:\s|$)/;
		const fallbackMatch = cleanText.match(fallbackAmountRegex);
		if (fallbackMatch) {
			result.amount = fallbackMatch[1];
		}
	}

	// 2. Date and Time
	// Support DD-MM-YYYY, DD/MM/YY, DD MMM YYYY, etc.
	// Also look for time HH:mm
	const dateRegex = /(\d{1,2}\s(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s\d{2,4})|(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/i;
	const dateMatch = cleanText.match(dateRegex);
	if (dateMatch) {
		result.date_time = dateMatch[0];
		result.confidence! += 0.1;
	}

	const timeRegex = /(\d{1,2}:\d{2}(?::\d{2})?\s?(?:AM|PM)?)/i;
	const timeMatch = cleanText.match(timeRegex);
	if (timeMatch) {
		result.date_time += (result.date_time ? ' ' : '') + timeMatch[0];
	}

	// 3. Paid To (Merchant / Person)
	// Common keywords in Indian apps: "Paid to", "To:", "Merchant Name", "Transfer to"
	const paidToKeywords = /(?:Paid to|To|Transfer to|Beneficiary|Merchant|Receiver|Sent to)\s*:?\s*([^0-9\n]{3,30})/i;
	const paidToMatch = cleanText.match(paidToKeywords);
	if (paidToMatch) {
		result.paid_to = paidToMatch[1].trim();
		result.confidence! += 0.1;
	} else {
		// Try to find UPI ID as a hint for merchant/person
		const upiRegex = /([a-zA-Z0-9.\-_]{3,}@[a-zA-Z]{3,})/;
		const upiMatch = cleanText.match(upiRegex);
		if (upiMatch) {
			result.paid_to = upiMatch[1];
		}
	}

	// 4. Last 4 Digits
	// Card, Account, UPI reference
	const last4Regex = /(?:A\/c|Acc|Account|Card|Ref|Ending in)\s*(?:[X\*]*\s*)?(\d{4})/i;
	const last4Match = cleanText.match(last4Regex);
	if (last4Match) {
		result.last4 = last4Match[1];
		result.confidence! += 0.1;
	}

	return result;
}
