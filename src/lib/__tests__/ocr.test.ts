import { describe, it, expect } from 'vitest';
import { parseOCRText } from '../ocr';

describe('OCR Parsing Heuristics', () => {
	it('should parse GPay style receipt', () => {
		const text = `
            Paid to
            Zomato
            ₹ 452.50
            Completed • Jan 12, 2024
            UPI ID: zomato@hdfcbank
            From: HDFC Bank (XXXX 1234)
            Google Transaction ID: CICAgICAgICA...
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('452.50');
		expect(result.paid_to.value).toBe('Zomato');
		expect(result.last4.value).toBe('1234');
	});

	it('should parse PhonePe style receipt', () => {
		const text = `
            Transaction Successful
            Paid to: Reliance Digital
            Amount: ₹1,500
            05:30 PM on 15-02-2024
            Debited from: XXXXXX7890
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('1500');
		expect(result.paid_to.value).toBe('Reliance Digital');
		expect(result.last4.value).toBe('7890');
		expect(result.date_time.value).toBe('15-02-2024');
	});

	it('should fallback to VPA if merchant name not found after keyword', () => {
		const text = `
            To:
            merchant@upi
            INR 200.00
            12/03/2024
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('200.00');
		expect(result.paid_to.value).toBe('merchant@upi');
		expect(result.date_time.value).toBe('12/03/2024');
	});

    it('should handle "Rs." and "RS"', () => {
        const text1 = "Total: Rs. 150.75";
        const text2 = "Amount RS 500";
        expect(parseOCRText(text1).amount.value).toBe('150.75');
        expect(parseOCRText(text2).amount.value).toBe('500');
    });
});
