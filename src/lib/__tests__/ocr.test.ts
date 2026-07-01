import { describe, it, expect } from 'vitest';
import { parseOCRText } from '../ocr';

describe('OCR Parsing', () => {
	it('should parse GPay style receipt', () => {
		const text = `
			Google Pay
			Successfully paid to
			Starbucks Coffee
			₹ 450.00
			Transaction ID: 123456789
			Jan 15, 2024 10:30 AM
			Debited from A/c XX1234
		`;
		const result = parseOCRText(text);
		expect(result.amount).toBe('450.00');
		expect(result.paid_to).toBe('Starbucks Coffee');
		expect(result.last4).toBe('1234');
		expect(result.date_time).toBe('Jan 15, 2024');
	});

	it('should parse PhonePe style receipt', () => {
		const text = `
			PhonePe
			Transaction Successful
			Paid to
			AMAZON INDIA
			₹1,299
			12 Feb 2024
			Debited from
			XXXXXX7890
		`;
		const result = parseOCRText(text);
		expect(result.amount).toBe('1299');
		expect(result.paid_to).toBe('AMAZON INDIA');
		expect(result.last4).toBe('7890');
		expect(result.date_time).toBe('12 Feb 2024');
	});

	it('should parse Paytm style receipt', () => {
		const text = `
			Paytm
			Paid Successfully
			To: Reliance Digital
			RS. 5000.50
			15/03/2024
			Wallet Balance Used
		`;
		const result = parseOCRText(text);
		expect(result.amount).toBe('5000.50');
		expect(result.paid_to).toBe('Reliance Digital');
		expect(result.date_time).toBe('15/03/2024');
	});

	it('should handle VPA in merchant name', () => {
		const text = `
			Paid to
			merchant@okicici
			INR 100
		`;
		const result = parseOCRText(text);
		expect(result.paid_to).toBe('merchant@okicici');
		expect(result.amount).toBe('100');
	});
});
