import { describe, it, expect } from 'vitest';
import { parseOCRText } from '../ocr';

describe('parseOCRText', () => {
	it('should parse a typical GPay/UPI receipt', () => {
		const text = `
            Payment Successful
            Paid to: Swiggy
            ₹ 450.50
            Date: 15-05-2024
            A/c ending in 1234
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('450.50');
		expect(result.paid_to.value).toBe('Swiggy');
		expect(result.date_time.value).toBe('2024-05-15');
		expect(result.last4.value).toBe('1234');
	});

	it('should handle different date formats', () => {
		const text = `Paid to: Amazon.in\nTotal: 1,299.00\nDate: 05/12/23\nCARD 9876`;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('1299.00');
		expect(result.date_time.value).toBe('2023-12-05');
		expect(result.last4.value).toBe('9876');
	});

	it('should handle "Transfer to" and "INR"', () => {
		const text = `Transfer to Rajesh Kumar\nINR 500\n10-10-2024`;
		const result = parseOCRText(text);
		expect(result.paid_to.value).toBe('Rajesh Kumar');
		expect(result.amount.value).toBe('500');
		expect(result.date_time.value).toBe('2024-10-10');
	});

	it('should handle month names and "Debited"', () => {
		const text = `Debited: 1500.00\nTo: Big Basket\nDate: 22 May 2024`;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('1500.00');
		expect(result.paid_to.value).toBe('Big Basket');
		expect(result.date_time.value).toBe('2024-05-22');
	});
});
