import { describe, it, expect } from 'vitest';
import { parseOCRText } from '../ocr';

describe('parseOCRText', () => {
	it('should parse PhonePe receipt format', () => {
		const text = `
			Transaction Successful
			Paid to
			Starbucks Coffee
			₹ 450.00
			12-05-2024
			Debited from
			XXXX 1234
		`;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('450.00');
		expect(result.paid_to.value).toBe('STARBUCKS COFFEE');
		expect(result.date_time.value).toBe('12-05-2024');
		expect(result.last4.value).toBe('1234');
	});

	it('should parse GPay style receipt', () => {
		const text = `
			INR 1,200.50 sent to
			John Doe
			john@okaxis
			May 15, 2024
			Acc No: 5678
		`;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('1200.50');
		expect(result.paid_to.value).toBe('JOHN DOE');
		expect(result.last4.value).toBe('5678');
	});

	it('should handle RS keyword and DD/MM/YY format', () => {
		const text = `
			PAID TO: RELIANCE FRESH
			RS 890
			DATE: 20/06/24
		`;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('890');
		expect(result.paid_to.value).toBe('RELIANCE FRESH');
		expect(result.date_time.value).toBe('20/06/24');
	});

    it('should handle multiline merchant names', () => {
        const text = `
            PAID TO
            PIZZA HUT
            BENGALURU
            AMOUNT: 1500
        `;
        const result = parseOCRText(text);
        expect(result.paid_to.value).toBe('PIZZA HUT');
        expect(result.amount.value).toBe('1500');
    });
});
