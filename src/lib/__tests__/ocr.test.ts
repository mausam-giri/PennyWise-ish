import { describe, it, expect } from 'vitest';
import { parseOCRText } from '../ocr';

describe('OCR Parsing Heuristics', () => {
	it('should extract amount from Indian format (₹)', () => {
		const text = 'Paid to Merchant\nAmount: ₹540.00\nTransaction ID: 12345';
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('540.00');
		expect(result.amount.confidence).toBeGreaterThan(0.8);
	});

	it('should extract amount with RS prefix', () => {
		const text = 'BILL DETAILS\nTOTAL: RS. 1,250.50\nDATE: 12/05/2023';
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('1250.50');
	});

	it('should extract date and time', () => {
		const text = 'Success!\nDate: 15-08-2023\nTime: 02:30 PM\nPaid to: John Doe';
		const result = parseOCRText(text);
		expect(result.date_time.value).toContain('15-08-2023');
		expect(result.date_time.value).toContain('02:30 PM');
	});

	it('should extract merchant name using PAID TO', () => {
		const text = 'GOOGLE PAY\nPAID TO: STARBUCKS COFFEE\nAMOUNT: ₹350';
		const result = parseOCRText(text);
		expect(result.paid_to.value).toBe('STARBUCKS COFFEE');
	});

	it('should extract UPI ID as fallback merchant', () => {
		const text = 'Sent to\nmarchant@okicici\n₹100.00';
		const result = parseOCRText(text);
		expect(result.paid_to.value).toBe('marchant@okicici');
	});

	it('should extract last 4 digits of account', () => {
		const text = 'Debited from\nA/C XX1234\nBalance: ₹10,000';
		const result = parseOCRText(text);
		expect(result.last4.value).toBe('1234');
	});

    it('should handle noisy text from a screenshot', () => {
        const text = `
            10:45 AM
            Payment Successful
            ₹ 1,500.00
            To: Reliance Digital
            reliance@hdfcbank
            From: HDFC Bank A/c XX9876
            Date: 20/10/2023
        `;
        const result = parseOCRText(text);
        expect(result.amount.value).toBe('1500.00');
        expect(result.paid_to.value).toBe('Reliance Digital');
        expect(result.last4.value).toBe('9876');
        expect(result.date_time.value).toContain('20/10/2023');
    });
});
