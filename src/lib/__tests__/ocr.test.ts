import { describe, it, expect } from 'vitest';
import { parseOCRText } from '../ocr';

describe('OCR Parsing Logic', () => {
	it('should extract amount from Indian formats', () => {
		const text1 = 'PAID TO MERCHANT\n₹ 500.00\nON 12 JAN 2024';
		expect(parseOCRText(text1).amount.value).toBe('500.00');

		const text2 = 'RS. 1,200.50 DEBITED FROM A/C';
		expect(parseOCRText(text2).amount.value).toBe('1200.50');

		const text3 = 'TOTAL INR 450 PAID';
		expect(parseOCRText(text3).amount.value).toBe('450');
	});

	it('should extract date from various formats', () => {
		const text = 'DATE: 12/05/2024\nTIME: 14:30';
		expect(parseOCRText(text).date_time.value).toBe('12/05/2024');

		const text2 = 'PAID ON 15 JAN 2024';
		expect(parseOCRText(text2).date_time.value).toBe('15 JAN 2024');
	});

	it('should extract merchant name', () => {
		const text = 'PAID TO STARBUCKS COFFEE\nVIA UPI';
		expect(parseOCRText(text).paid_to.value).toBe('STARBUCKS COFFEE');

		const text2 = 'TRANSFER TO AMIT KUMAR ON GPAY';
		expect(parseOCRText(text2).paid_to.value).toBe('AMIT KUMAR');
	});

	it('should fallback to VPA if merchant name not found', () => {
		const text = 'UPI ID: merchant@okaxis';
		// It converts everything to uppercase in parseOCRText
		expect(parseOCRText(text).paid_to.value).toBe('MERCHANT');
	});

	it('should extract last 4 digits of account/card', () => {
		const text = 'DEBITED FROM A/C XX1234';
		expect(parseOCRText(text).last4.value).toBe('1234');

		const text2 = 'CARD ENDING IN 5678';
		expect(parseOCRText(text2).last4.value).toBe('5678');
	});
});
