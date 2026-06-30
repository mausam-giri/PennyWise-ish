import { describe, it, expect } from 'vitest';
import { parseOCRText } from '../ocr';

describe('OCR Parsing Logic', () => {
	it('should parse GPay style receipt', () => {
		const text = `
            PAID TO
            RELIANCE RETAIL
            ₹1,250.50
            COMPLETED
            15-05-2024
            UPI ID: reliance@okicici
            Transaction ID: 123456789
            DEBITED FROM
            XXXX 1234
        `;
		const result = parseOCRText(text);
		expect(result.amount).toBe('1250.50');
		expect(result.paid_to).toBe('RELIANCE RETAIL');
		expect(result.date_time).toBe('15-05-2024');
		expect(result.last4).toBe('1234');
	});

	it('should parse PhonePe style receipt with alphanumeric date', () => {
		const text = `
            MERCHANT
            Starbucks Coffee
            Amount: RS 450
            Status: SUCCESS
            Date: 12 May 2024
            A/C: 9876
        `;
		const result = parseOCRText(text);
		expect(result.amount).toBe('450');
		expect(result.paid_to).toBe('Starbucks Coffee');
		expect(result.date_time).toBe('12 May 2024');
		expect(result.last4).toBe('9876');
	});

	it('should fallback to VPA if merchant keyword is missing', () => {
		const text = `
            Sent to
            someone@upi
            ₹500.00
            10/06/2024
        `;
		const result = parseOCRText(text);
		expect(result.amount).toBe('500.00');
		expect(result.paid_to).toBe('someone@upi');
	});

    it('should handle noisy text around merchant', () => {
        const text = `
            PAID TO
            SUCCESS
            BIG BAZAAR
            TOTAL AMT RS. 1,000
        `;
        const result = parseOCRText(text);
        expect(result.paid_to).toBe('BIG BAZAAR');
        expect(result.amount).toBe('1000');
    });
});
