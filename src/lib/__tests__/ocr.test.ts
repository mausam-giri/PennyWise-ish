import { describe, it, expect } from 'vitest';
import { parseOCRText } from '../ocr';

describe('OCR Parsing Logic', () => {
	it('should parse GPay style receipt', () => {
		const text = `
            Payment successful
            ₹450.00
            Paid to
            Starbucks Coffee
            Date: 12-05-2026
            Ref No: 123456789012
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('450.00');
		expect(result.paid_to.value).toBe('Starbucks Coffee');
		expect(result.date_time.value).toBe('12-05-2026');
	});

	it('should parse PhonePe style receipt', () => {
		const text = `
            Transaction Successful
            Paid to: Big Bazaar
            Amount: RS. 1,250.50
            Date: 15/06/2026
            A/C: 9876
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('1250.50');
		expect(result.paid_to.value).toBe('Big Bazaar');
		expect(result.date_time.value).toBe('15/06/2026');
		expect(result.last4.value).toBe('9876');
	});

	it('should handle UPI ID as merchant', () => {
		const text = `
            Transfer to
            merchant@okicici
            ₹100
            10-10-2026
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('100');
		expect(result.paid_to.value).toBe('merchant@okicici');
	});

    it('should handle messy OCR text', () => {
        const text = `
            BILL
            TOTAL 899.00
            Date 20/02/2026
            Paid to:
            DOMINOS PIZZA
            INDIA
            Ref 5566
        `;
        const result = parseOCRText(text);
        expect(result.amount.value).toBe('899.00');
        expect(result.paid_to.value).toBe('DOMINOS PIZZA');
        expect(result.last4.value).toBe('5566');
    });
});
