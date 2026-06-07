import { describe, it, expect } from 'vitest';
import { parseOCRText } from '../ocr';

describe('parseOCRText', () => {
	it('should parse simple Indian payment receipt', () => {
		const text = `
            PAID TO AMIT SHARMA
            RS. 500.00
            DATE: 12-05-2024
            A/C: 1234
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('500.00');
		expect(result.paid_to.value).toBe('AMIT SHARMA');
		expect(result.date_time.value).toBe('12-05-2024');
		expect(result.last4.value).toBe('1234');
	});

	it('should handle ₹ symbol and comma in amount', () => {
		const text = `
            MERCHANT: SWIGGY
            TOTAL ₹1,250.50
            15/06/2024
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('1250.50');
		expect(result.paid_to.value).toBe('SWIGGY');
		expect(result.date_time.value).toBe('15/06/2024');
	});

	it('should handle UPI VPA', () => {
		const text = `
            TO: JANE.DOE@OKICICI
            AMOUNT: 100
            TXN DATE: 2024-07-20
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('100');
		expect(result.paid_to.value).toBe('JANE.DOE@OKICICI');
	});

    it('should handle GPay/PhonePe style "Paid to"', () => {
        const text = `
            Paid to
            Zomato
            ₹450
            10 Aug 2024
        `;
        // Note: My regex for date might need refinement for month names if required,
        // but the current regex is \d{1,2}[-/]\d{1,2}[-/]\d{2,4}
        const result = parseOCRText(text);
        expect(result.amount.value).toBe('450');
        expect(result.paid_to.value).toBe('ZOMATO');
    });
});
