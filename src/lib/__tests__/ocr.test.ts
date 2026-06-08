import { describe, it, expect } from 'vitest';
import { parseOCRText } from '../ocr';

describe('OCR Parsing Logic', () => {
	it('should parse GPay style receipt', () => {
		const text = `
      Paid to
      Zomato Limited
      ₹450.00
      Completed
      Oct 24, 2023 1:30 PM
      UPI transaction ID
      329712345678
      From: AXIS BANK (XXXX 1234)
      Google Pay
    `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('450.00');
		expect(result.paid_to.value).toBe('Zomato Limited');
		expect(result.last4.value).toBe('1234');
	});

	it('should parse PhonePe style receipt', () => {
		const text = `
      Transaction Successful
      Paid to: STARBUCKS COFFEE
      Amount: ₹ 285
      05:14 PM on 15 Nov 2023
      Transaction ID: T231115171401234567890
      Debited from: XXXXXX9876
    `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('285');
		expect(result.paid_to.value).toBe('STARBUCKS COFFEE');
		expect(result.last4.value).toBe('9876');
	});

	it('should parse Paytm style receipt', () => {
		const text = `
      Paid Successfully to
      Big Bazaar
      ₹ 1,240.50
      12 Jan 2024, 08:30 PM
      Wallet Txn ID: 456789123
      A/c no. XXXXXXXX5566
    `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('1240.50');
		expect(result.paid_to.value).toBe('Big Bazaar');
		expect(result.last4.value).toBe('5566');
	});

	it('should parse UPI ID as merchant if name not found', () => {
		const text = `
      Sent to
      merchant.name@okaxis
      RS 150
    `;
		const result = parseOCRText(text);
		expect(result.amount.value).toBe('150');
		expect(result.paid_to.value).toBe('merchant.name@okaxis');
	});
});
