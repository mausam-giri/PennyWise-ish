import { parseOCRText } from './ocr';

const testCases = [
	{
		name: 'GPay Screenshot',
		text: `
Paid to
Coffee Day
₹ 250.00
Completed
Oct 20, 2023 10:30 AM
UPI Ref: 329485720495
A/C: XXXX1234
`,
		expected: {
			amount: '250.00',
			paid_to: 'Coffee Day',
			date_time: 'Oct 20, 2023',
			last4: '1234'
		}
	},
	{
		name: 'PhonePe Screenshot',
		text: `
Transaction Successful
Paid to
Big Bazaar
₹1,500
15 Jan 2024
Debited from
XXXX 5678
Ref no: 401234567890
`,
		expected: {
			amount: '1500',
			paid_to: 'Big Bazaar',
			date_time: '15 Jan 2024',
			last4: '5678'
		}
	},
	{
		name: 'Generic Receipt',
		text: `
CITY MART
DATE: 05/12/2023
TOTAL AMT: 450.75
CASH
REF: 9999
`,
		expected: {
			amount: '450.75',
			paid_to: 'CITY MART',
			date_time: '05/12/2023',
			last4: '9999'
		}
	}
];

function runTests() {
	console.log('Running OCR Parser Tests...');
	let passed = 0;

	testCases.forEach((tc) => {
		const result = parseOCRText(tc.text);
		console.log(`\nTest Case: ${tc.name}`);

		const matchesAmount = result.amount.includes(tc.expected.amount);
		const matchesPaidTo = result.paid_to.toLowerCase().includes(tc.expected.paid_to.toLowerCase()) || tc.expected.paid_to.toLowerCase().includes(result.paid_to.toLowerCase());
		const matchesDate = result.date_time.includes(tc.expected.date_time) || tc.expected.date_time.includes(result.date_time);
		const matchesLast4 = result.last4 === tc.expected.last4;

		if (matchesAmount && matchesPaidTo && matchesDate && matchesLast4) {
			console.log('✅ Passed');
			passed++;
		} else {
			console.log('❌ Failed');
			console.log('Expected:', tc.expected);
			console.log('Received:', result);
		}
	});

	console.log(`\nResults: ${passed}/${testCases.length} passed`);
}

runTests();
