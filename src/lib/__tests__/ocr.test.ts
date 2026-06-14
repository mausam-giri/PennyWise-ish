import { describe, it, expect } from 'vitest';
import { parseOCRText } from '../ocr';

describe('OCR Parsing Logic', () => {
	it('should parse GPay/PhonePe style receipts correctly', () => {
		const gpayText = `
      PAID TO
      RELIANCE RETAIL
      ₹ 1,240.50
      14-06-2026 10:30 AM
      DEBITED FROM XXXX 1234
      TRANSACTION SUCCESSFUL
    `;
		const result = parseOCRText(gpayText);
		expect(result.amount.value).toBe('1240.50');
		expect(result.paid_to.value).toBe('RELIANCE RETAIL');
		expect(result.date_time.value).toBe('14-06-2026');
		expect(result.last4.value).toBe('1234');
	});

	it('should handle INR prefix and different date format', () => {
		const receiptText = `
      MERCHANT: STARBUCKS COFFEE
      TOTAL AMT: INR 450.00
      DATE: 12/05/26
      A/C: 9876
    `;
		const result = parseOCRText(receiptText);
		expect(result.amount.value).toBe('450.00');
		expect(result.paid_to.value).toBe('STARBUCKS COFFEE');
		expect(result.date_time.value).toBe('12/05/26');
		expect(result.last4.value).toBe('9876');
	});

	it('should fallback to standalone amount if no keyword found', () => {
		const simpleText = `
      RANDOM STORE
      45.00
      01-01-2026
    `;
		const result = parseOCRText(simpleText);
		expect(result.amount.value).toBe('45.00');
		expect(result.date_time.value).toBe('01-01-2026');
	});

  it('should clean up noise from merchant names', () => {
    const noisyText = `
      PAID TO
      AMAZON PAY BILL PAYMENT SUCCESSFUL
      RS. 1500
    `;
    const result = parseOCRText(noisyText);
    expect(result.paid_to.value).toBe('AMAZON PAY');
    expect(result.amount.value).toBe('1500');
  });
});
