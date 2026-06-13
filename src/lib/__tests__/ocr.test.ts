import { describe, it, expect } from 'vitest';
import { parseOCRText } from '../ocr';

describe('parseOCRText', () => {
	it('should parse a typical GPay receipt', () => {
		const text = `
            Payment Successful
            ₹ 1,250.00
            Paid to
            Zomato Media Pvt Ltd
            zomato@bank
            Date: 15-05-2024 12:30 PM
            UPI Transaction ID: 412345678901
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('1250.00');
		expect(result.paid_to.value).toBe('Zomato Media Pvt Ltd');
		expect(result.date_time.value).toBe('15-05-2024 12:30 PM');
	});

	it('should parse a PhonePe receipt', () => {
		const text = `
            Transaction Successful
            Amount: RS. 450
            To: Reliance Retail
            reliance@ybl
            20/05/24
            Debited from: XXXXXXXX1234
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('450');
		expect(result.paid_to.value).toBe('Reliance Retail');
		expect(result.date_time.value).toBe('20/05/24');
		expect(result.last4.value).toBe('1234');
	});

	it('should handle noisy text and merchant fallback', () => {
		const text = `
            PAID TO
            SUCCESSFUL
            Big Bazaar
            RS 2,999.00
            Transaction Date
            12-12-2023
            Ref No: 9876543210
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('2999.00');
		expect(result.paid_to.value).toBe('Big Bazaar');
		expect(result.date_time.value).toBe('12-12-2023');
	});

	it('should extract last 4 digits from various formats', () => {
		const text = `
            Paid using Card
            CARD: **** 5678
            A/C: XXXXXX9012
            REF: 12345678
        `;
		const result = parseOCRText(text);
		expect(result.last4.value).toBe('9012'); // Prioritizes A/C or last match
	});

    it('should fallback to VPA if no merchant name found', () => {
        const text = `
            Sent ₹500
            to
            john.doe@okicici
            on 01-01-2024
        `;
        const result = parseOCRText(text);
        expect(result.amount.value).toBe('500');
        expect(result.paid_to.value).toBe('john.doe@okicici');
    });
});
