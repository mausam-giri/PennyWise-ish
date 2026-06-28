import { describe, it, expect } from 'vitest';
import { parseOCRText } from '../ocr';

describe('OCR Parsing', () => {
	it('should parse GPay/UPI style receipts', () => {
		const text = `
            Payment Successful
            ₹ 1,250.00
            Paid to
            Starbucks Coffee
            25 Oct 2023, 10:30 AM
            UPI ID: starbucks@hdfcbank
            Transaction ID: 123456789012
            Debited from
            XXXX 1234
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('1250.00');
		expect(result.paid_to.value).toBe('Starbucks Coffee');
		expect(result.last4.value).toBe('1234');
	});

	it('should parse PhonePe style receipts', () => {
		const text = `
            Transaction Successful
            Amount: RS. 500
            To: Reliance Fresh
            Date: 12/11/2023
            Account: XX 5678
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('500');
		expect(result.paid_to.value).toBe('Reliance Fresh');
		expect(result.date_time.value).toBe('12/11/2023');
		expect(result.last4.value).toBe('5678');
	});

	it('should parse bank SMS style screenshots', () => {
		const text = `
            Alert: Rs. 2499.00 spent on your Card XX9012 at AMZ*MARKETPLACE on 01-12-23.
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('2499.00');
		expect(result.paid_to.value).toBe('AMZ*MARKETPLACE');
		expect(result.last4.value).toBe('9012');
	});
});
