import { describe, it, expect } from 'vitest';
import { parseOCRText } from '../ocr';

describe('parseOCRText', () => {
    it('should parse GPay style receipt', () => {
        const text = `
            Success
            ₹ 150.00
            Paid to
            Starbucks Coffee
            25 Dec 2024
            Transaction ID: 1234567890
            Debited from
            XXXX 1234
        `;
        const result = parseOCRText(text);
        expect(result.amount).toBe('150.00');
        expect(result.paid_to).toBe('Starbucks Coffee');
        expect(result.last4).toBe('1234');
    });

    it('should parse PhonePe style receipt', () => {
        const text = `
            Transaction Successful
            Amount: ₹500
            Paid to: Reliance Fresh
            Date: 10/01/2025
            A/C: XXXXXXXX5678
        `;
        const result = parseOCRText(text);
        expect(result.amount).toBe('500');
        expect(result.paid_to).toBe('Reliance Fresh');
        expect(result.date_time).toBe('10/01/2025');
        expect(result.last4).toBe('5678');
    });
});
