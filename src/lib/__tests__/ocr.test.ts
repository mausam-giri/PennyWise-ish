import { describe, it, expect } from 'vitest';
import { parseOCRText } from '../ocr';

describe('OCR Parsing Heuristics', () => {
	it('should extract amount, merchant, and date from a PhonePe receipt', () => {
		const text = `
            PhonePe
            Transaction Successful
            Paid to
            Big Bazaar
            ₹ 1,250.00
            05-12-2023 14:30:45
            Transaction ID: T231205143045
            Debited from
            XXXX 1234
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('1250.00');
		expect(result.paid_to.value).toBe('Big Bazaar');
		expect(result.date_time.value).toContain('05-12-2023');
		expect(result.date_time.value).toContain('14:30:45');
		expect(result.last4.value).toBe('1234');
	});

	it('should extract merchant name from the next line after "Paid to"', () => {
		const text = `
            PAID TO
            ZOMATO PAY
            INR 450
            10/11/23
        `;
		const result = parseOCRText(text);
		expect(result.paid_to.value).toBe('ZOMATO PAY');
		expect(result.amount.value).toBe('450');
	});

	it('should handle GPay format with UPI ID', () => {
		const text = `
            Google Pay
            Paid to
            Ramesh Kumar
            ramesh.kumar@okicici
            ₹500.00
            Completed
            Nov 22, 2023 11:20 AM
        `;
		const result = parseOCRText(text);
		expect(result.paid_to.value).toBe('ramesh.kumar@okicici');
		expect(result.amount.value).toBe('500.00');
		expect(result.date_time.value).toContain('11:20 AM');
	});

	it('should extract last 4 digits from "Debited from" or "A/C"', () => {
		const text = `
            Amount: RS 2000
            Debited from A/C XX9988
            To: Reliance Digital
        `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('2000');
		expect(result.last4.value).toBe('9988');
		expect(result.paid_to.value).toBe('Reliance Digital');
	});

	it('should filter out "SUCCESSFUL" or "PAYMENT" from merchant names', () => {
		const text = `
            PAID TO: SUCCESSFUL
            STARBUCKS
            Total: 350.00
        `;
		const result = parseOCRText(text);
		// It should skip "SUCCESSFUL" and ideally find STARBUCKS if it followed heuristics
		// In our current implementation, if the line after PAID TO is merchant, it should work.
		expect(result.paid_to.value).toBe('STARBUCKS');
	});
});
