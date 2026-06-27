import { describe, it, expect } from 'vitest';
import { parseOCRText } from '../ocr';

describe('OCR Parsing Logic', () => {
	it('should parse GPay style receipt', () => {
		const text = `
            Paid to
            Starbucks Coffee
            ₹ 450.00
            Completed
            Dec 24, 2024 10:30 AM
            UPI Transaction ID
            123456789012
            Debited from
            XXXX 1234
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('450.00');
		expect(result.paid_to.value).toBe('Starbucks Coffee');
		expect(result.last4.value).toBe('1234');
		expect(result.date_time.value).toBe('Dec 24 2024');
	});

	it('should parse PhonePe style receipt', () => {
		const text = `
            Transaction Successful
            Paid to:
            Big Bazaar
            Rs. 1,200
            Date: 15/05/2024
            A/C: XXXXXXXX5678
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('1200');
		expect(result.paid_to.value).toBe('Big Bazaar');
		expect(result.last4.value).toBe('5678');
		expect(result.date_time.value).toBe('15/05/2024');
	});

	it('should fallback to VPA if merchant name not found', () => {
		const text = `
            Payment to
            merchant.name@okaxis
            INR 50.00
            20-01-2024
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('50.00');
		expect(result.paid_to.value).toBe('merchant.name@okaxis');
		expect(result.date_time.value).toBe('20-01-2024');
	});

    it('should handle "Paid to" on empty line followed by name', () => {
        const text = `
            PAID TO
            John Doe
            ₹100
        `;
        const result = parseOCRText(text);
        expect(result.paid_to.value).toBe('John Doe');
        expect(result.amount.value).toBe('100');
    });
});
