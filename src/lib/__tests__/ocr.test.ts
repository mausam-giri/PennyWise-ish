import { describe, it, expect } from 'vitest';
import { parseOCRText } from '../ocr';

describe('parseOCRText', () => {
    it('should parse GPay style receipt', () => {
        const text = `
            PAID TO
            John Doe
            ₹ 1,250.00
            SUCCESSFUL
            15-05-2024 10:30 AM
            DEBITED FROM XXXX 1234
        `;
        const result = parseOCRText(text);
        expect(result.amount.value).toBe('1250.00');
        expect(result.paid_to.value).toBe('John Doe');
        expect(result.date_time.value).toBe('15-05-2024 10:30 AM');
        expect(result.last4.value).toBe('1234');
    });

    it('should parse PhonePe style receipt', () => {
        const text = `
            Transaction Successful
            Paid to: Awesome Store
            Amount: RS. 500.00
            Date: 20/05/24
            UPI ID: merchant@upi
        `;
        const result = parseOCRText(text);
        expect(result.amount.value).toBe('500.00');
        expect(result.paid_to.value).toBe('Awesome Store');
        expect(result.date_time.value).toBe('20/05/24');
    });

    it('should fallback to UPI ID if merchant name not found', () => {
        const text = `
            Paid to
            xyz@okaxis
            INR 99.00
        `;
        const result = parseOCRText(text);
        expect(result.amount.value).toBe('99.00');
        expect(result.paid_to.value).toBe('xyz@okaxis');
    });
});
