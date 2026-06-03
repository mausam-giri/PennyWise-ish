import { describe, it, expect } from 'vitest';
import { parseOCRText } from '../ocr';

describe('parseOCRText', () => {
	it('should parse simple Indian UPI format', () => {
		const text = `
            Paid to
            RESTAURANT NAME
            ₹ 450.00
            03-06-2024
            Acc **1234
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('450.00');
		expect(result.date_time.value).toBe('03-06-2024');
		expect(result.paid_to.value).toBe('RESTAURANT NAME');
		expect(result.last4.value).toBe('1234');
	});

	it('should parse noisy text with RS prefix', () => {
		const text = `
            BILL PAYMENT
            TO: ELECTRICITY BOARD
            RS. 1,200.50
            DATE: 15 MAY 2024
            A/C XXXXXX7890
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('1200.50');
		expect(result.date_time.value).toBe('15 MAY 2024');
		expect(result.paid_to.value).toBe('ELECTRICITY BOARD');
		expect(result.last4.value).toBe('7890');
	});

    it('should handle VPA and DEBITED keyword', () => {
		const text = `
            DEBITED FROM BANK
            VPA: merchant@upi
            AMT: ₹50.00
            10/06/24
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('50.00');
		expect(result.date_time.value).toBe('10/06/24');
		expect(result.paid_to.value).toBe('merchant@upi');
	});
});
