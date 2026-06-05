import { describe, it, expect } from 'vitest';
import { parseOCRText } from '../ocr';

describe('OCR Parsing', () => {
	it('should extract amount from Indian formats', () => {
		const text = 'Total Amount: ₹ 500.00 Paid Successfully';
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('500.00');
		expect(result.amount.confidence).toBeGreaterThan(0.5);
	});

	it('should handle RS. format', () => {
		const text = 'DEBITED RS. 1,234.56 AT AMAZON';
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('1234.56');
	});

	it('should extract date', () => {
		const text = 'Date: 25-12-2024 Time: 10:00 AM';
		const result = parseOCRText(text);
		expect(result.date_time.value).toBe('25-12-2024');
	});

	it('should extract merchant name', () => {
		const text = 'PAID TO: SWIGGY LUNCH ORDER';
		const result = parseOCRText(text);
		expect(result.paid_to.value).toBe('SWIGGY LUNCH ORDER');
	});

	it('should extract last 4 digits', () => {
		const text = 'Paid via CARD XXXX 1234';
		const result = parseOCRText(text);
		expect(result.last4.value).toBe('1234');
	});
});
