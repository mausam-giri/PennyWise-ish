import { describe, it, expect } from 'vitest';
import { parseOCRText } from '../ocr';

describe('OCR Parsing Logic', () => {
	it('should parse a typical UPI receipt', () => {
		const text = `
            Payment Successful
            PAID TO: Starbucks Coffee
            Amount: ₹ 250.00
            Date: 25-05-2024 10:30 AM
            Ref: XXXX 1234
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('250.00');
		expect(result.paid_to.value).toBe('Starbucks Coffee');
		expect(result.date_time.value).toContain('25-05-2024');
		expect(result.last4.value).toBe('1234');
	});

	it('should handle different currency symbols and formats', () => {
		const text = 'TOTAL: INR 1,250.50';
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('1250.50');
	});

	it('should extract merchant from "MERCHANT: " keyword', () => {
		const text = 'MERCHANT: Reliance Fresh\nDate: 01/01/24';
		const result = parseOCRText(text);
		expect(result.paid_to.value).toBe('Reliance Fresh');
	});

	it('should handle "DEBITED FROM" for last 4 digits', () => {
		const text = 'DEBITED FROM A/C NO. XX9876';
		const result = parseOCRText(text);
		expect(result.last4.value).toBe('9876');
	});

    it('should extract date in DD MMM YYYY format', () => {
        const text = 'Date: 15 May 2024 09:15 PM';
        const result = parseOCRText(text);
        expect(result.date_time.value).toContain('15 May 2024');
        expect(result.date_time.value).toContain('09:15 PM');
    });
});
