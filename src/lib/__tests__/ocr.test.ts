import { describe, it, expect } from 'vitest';
import { parseOCRText } from '../ocr';

describe('OCR Parsing Logic', () => {
	it('extracts Indian amount correctly (₹)', () => {
		const text = 'PAID TO BIG BAZAAR\nAMOUNT: ₹1,250.50\nDATE: 12-05-2024';
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('1250.50');
	});

	it('extracts Indian amount correctly (INR)', () => {
		const text = 'MERCHANT: SWIGGY\nTOTAL INR 450.00\n15/06/2024';
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('450.00');
	});

	it('extracts Indian amount correctly (RS)', () => {
		const text = 'ZOMATO\nRS. 320\nREF: 123456789012';
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('320');
	});

	it('extracts merchant name correctly', () => {
		const text = 'PAID TO: RELIANCE FRESH\nAMOUNT: 800\nDATE: 20-05-2024';
		const result = parseOCRText(text);
		expect(result.paid_to.value).toBe('RELIANCE FRESH');
	});

	it('extracts merchant name from next line if keyword is alone', () => {
		const text = 'PAID TO\nSTARBUCKS COFFEE\n₹350';
		const result = parseOCRText(text);
		expect(result.paid_to.value).toBe('STARBUCKS COFFEE');
	});

	it('extracts date correctly', () => {
		const text = 'PAID TO AMAZON\nDATE: 25/12/2023\nAMOUNT: 1500';
		const result = parseOCRText(text);
		expect(result.date_time.value).toBe('25/12/2023');
	});

	it('extracts last 4 digits correctly (A/C)', () => {
		const text = 'DEBITED FROM A/C XX1234\n₹5000';
		const result = parseOCRText(text);
		expect(result.last4.value).toBe('1234');
	});

	it('extracts last 4 digits correctly (TXN)', () => {
		const text = 'TXN ID: 9876543210\nPAID TO GOOGLE';
		const result = parseOCRText(text);
		expect(result.last4.value).toBe('3210'); // Last 4 of the number
	});

	it('handles empty text gracefully', () => {
		const result = parseOCRText('');
		expect(result.amount.value).toBe('');
		expect(result.paid_to.value).toBe('');
	});
});
