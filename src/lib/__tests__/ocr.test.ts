import { describe, it, expect } from 'vitest';
import { parseOCRText } from '../ocr';

describe('OCR Parsing Heuristics', () => {
	it('should parse GPay style receipt', () => {
		const text = `
			Google Pay
			Paid to
			Zomato
			₹149.00
			Completed
			March 10, 2024 12:30 PM
			UPI Transaction ID: 407012345678
			To: zomato@paytm
			From: JOHN DOE (HDFC Bank)
			Google Pay Transaction ID
			CICAgKCr-LX_TQ
		`;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('149.00');
		expect(result.paid_to.value).toBe('Zomato');
		expect(result.paid_to.confidence).toBeGreaterThan(0.7);
	});

	it('should parse Paytm style receipt', () => {
		const text = `
			Paytm
			Paid to Big Bazaar
			Success
			Rs. 1,250.50
			15-03-2024 06:45 PM
			Ref No: 1234567890
		`;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('1250.50');
		expect(result.paid_to.value).toBe('Big Bazaar');
		expect(result.date_time.value).toBe('15-03-2024');
	});

	it('should parse PhonePe style receipt', () => {
		const text = `
			PhonePe
			Transaction Successful
			Paid to: Starbucks Coffee
			₹ 350
			02/04/2024
			Debited from: XXXX 1234
		`;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('350');
		expect(result.paid_to.value).toBe('Starbucks Coffee');
		expect(result.last4.value).toBe('1234');
	});

	it('should extract VPA if merchant name not found with keyword', () => {
		const text = `
			UPI Payment
			To: merchant@okaxis
			Amount: 500
		`;
		const result = parseOCRText(text);
		expect(result.paid_to.value).toBe('merchant@okaxis');
	});

	it('should handle noisy text', () => {
		const text = `
			BILL PAYMENT
			INR 2,999
			DATE: 20-05-2024
			ACC: 9876
		`;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('2999');
		expect(result.date_time.value).toBe('20-05-2024');
		expect(result.last4.value).toBe('9876');
	});
});
