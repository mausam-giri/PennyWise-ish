import { describe, it, expect } from 'vitest';
import { parseOCRText } from '../ocr';

describe('OCR Parsing', () => {
	it('should extract amount correctly', () => {
		const text = 'TOTAL AMOUNT: ₹1,250.50\nDATE: 12-06-2026';
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('1250.50');
		expect(result.amount.confidence).toBeGreaterThan(0.8);
	});

	it('should extract date correctly', () => {
		const text = 'PAID TO: SWIGGY\nDATE: 12/06/2026\nAMT: 450';
		const result = parseOCRText(text);
		expect(result.date_time.value).toBe('12/06/2026');
	});

	it('should extract merchant name using PAID TO heuristic', () => {
		const text = 'PAID TO\nRELIANCE RETAIL\nAMT: ₹500';
		const result = parseOCRText(text);
		expect(result.paid_to.value).toBe('RELIANCE RETAIL');
	});

	it('should extract merchant name using inline MERCHANT keyword', () => {
		const text = 'MERCHANT: STARBUCKS COFFEE\nSUCCESSFUL';
		const result = parseOCRText(text);
		expect(result.paid_to.value).toBe('STARBUCKS COFFEE');
	});

	it('should extract VPA as fallback merchant', () => {
		const text = 'TRANSFER SUCCESSFUL TO merchant@okaxis\nINR 100';
		const result = parseOCRText(text);
		expect(result.paid_to.value).toBe('merchant@okaxis');
	});

	it('should extract last 4 digits', () => {
		const text = 'DEBITED FROM A/C XX1234\nAMOUNT: 500';
		const result = parseOCRText(text);
		expect(result.last4.value).toBe('1234');
	});
});
