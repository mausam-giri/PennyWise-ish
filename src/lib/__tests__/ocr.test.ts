import { describe, it, expect } from 'vitest';
import { parseOCRText } from '../ocr';

describe('OCR Parsing', () => {
	it('should parse GPay style receipt', () => {
		const text = `
            PAID TO
            RELIANCE RETAIL
            ₹1,240.50
            COMPLETED
            15-10-2023 14:30
            UPI ID: merchant@okaxis
            DEBITED FROM
            XXXX 1234
        `;
		const result = parseOCRText(text);
		expect(result.amount).toBe('1240.50');
		expect(result.paid_to).toBe('RELIANCE RETAIL');
		expect(result.date_time).toBe('15-10-2023 14:30');
		expect(result.last4).toBe('1234');
	});

	it('should parse PhonePe style receipt', () => {
		const text = `
            Merchant
            Starbucks Coffee
            Transaction Successful
            Total Amount
            RS. 450
            Date: 20/12/23
            Paid using Card
            A/C XX9876
        `;
		const result = parseOCRText(text);
		expect(result.amount).toBe('450');
		expect(result.paid_to).toBe('STARBUCKS COFFEE');
		expect(result.date_time).toBe('20/12/23');
		expect(result.last4).toBe('9876');
	});

	it('should parse Bank SMS style notification', () => {
		const text = `
            Spent on your card ending 5566 at AMAZON INDIA on 05-01-2024.
            INR 2,999.00
        `;
		const result = parseOCRText(text);
		expect(result.amount).toBe('2999.00');
		expect(result.paid_to).toBe('AMAZON INDIA');
		expect(result.date_time).toBe('05-01-2024');
	});

	it('should handle noisy OCR text with keywords', () => {
		const text = `
            TO
            SUCCESS
            ZOMATO
            ₹542.00
        `;
		const result = parseOCRText(text);
		expect(result.amount).toBe('542.00');
		expect(result.paid_to).toBe('ZOMATO');
	});
});
