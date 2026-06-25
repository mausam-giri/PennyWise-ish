import { describe, it, expect } from 'vitest';
import { parseOCRText } from '../ocr';

describe('OCR Parsing Logic', () => {
	it('should parse GPay style receipt', () => {
		const text = `
            Payment Successful
            ₹150.00
            PAID TO
            Blue Tokai Coffee
            25 Dec 2024 10:30 AM
            UPI ID: bluetokai@hdfcbank
            DEBITED FROM
            XXXX 1234
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('150.00');
		expect(result.paid_to.value).toBe('Blue Tokai Coffee');
		expect(result.date_time.value).toContain('25 Dec 2024');
		expect(result.last4.value).toBe('1234');
	});

	it('should handle INR prefix and forward slash date', () => {
		const text = `
            INR 2,499.50
            MERCHANT: AMAZON INDIA
            DATE: 01/01/2025
            ACC NO: 5678
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('2499.50');
		expect(result.paid_to.value).toBe('AMAZON INDIA');
		expect(result.date_time.value).toBe('01/01/2025');
		expect(result.last4.value).toBe('5678');
	});

	it('should fallback to VPA if merchant name is noise', () => {
		const text = `
            PAID TO
            SUCCESSFUL
            recipient@upi
            Amount: 500
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('500');
		expect(result.paid_to.value).toBe('recipient@upi');
	});

    it('should extract merchant from next line if keyword line is empty', () => {
        const text = `
            PAID TO
            Starbucks Coffee
            Amount: 350.00
        `;
        const result = parseOCRText(text);
        expect(result.paid_to.value).toBe('Starbucks Coffee');
    });
});
