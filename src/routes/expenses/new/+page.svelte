<script lang="ts">
	import { saveReceiptLocally } from '$lib/storage';
	import { processReceipt } from '$lib/ocr';
	import { Camera } from '@capacitor/camera';
	import { page } from '$app/state';

	let { data } = $props();

	let selectedGroupId = $state(data.selectedGroupId || 0);
	let title = $state(page.url.searchParams.get('title') || '');
	let amount = $state(page.url.searchParams.get('amount') || '');
	let expenseDate = $state(page.url.searchParams.get('date') || new Date().toISOString().split('T')[0]);

	let members = $derived(data.members);
	let receiptUri = $state('');
	let isProcessingOCR = $state(false);

	async function takePhoto() {
		try {
			const image = await Camera.getPhoto({
				quality: 90,
				allowEditing: false,
				resultType: 'blob' as any
			});

			if (image.webPath) {
				const response = await fetch(image.webPath);
				const blob = await response.blob();
				const fileName = `receipt_${Date.now()}.jpg`;
				receiptUri = await saveReceiptLocally(blob, fileName);

				// Automatically trigger OCR for the taken photo
				await handleOCR(receiptUri);
			}
		} catch (error) {
			console.error('Error taking photo:', error);
		}
	}

	async function handleOCR(uri: string) {
		isProcessingOCR = true;
		try {
			const result = await processReceipt(uri);
			if (result.amount.value) amount = result.amount.value;
			if (result.paid_to.value) title = result.paid_to.value;
			if (result.date_time.value) {
				// Basic attempt to normalize date for the input[type=date]
				const dateMatch = result.date_time.value.match(/(\d{4})-(\d{2})-(\d{2})/);
				if (dateMatch) {
					expenseDate = result.date_time.value;
				}
			}
		} catch (error) {
			console.error('OCR failed:', error);
		} finally {
			isProcessingOCR = false;
		}
	}
</script>

<div class="p-4 max-w-md mx-auto pb-20">
	<h1 class="text-2xl font-bold mb-4">Add Expense</h1>
	<form method="POST" class="space-y-4">
		<input type="hidden" name="receiptUrl" value={receiptUri} />

		<div>
			<label for="groupId" class="block text-sm font-medium">Group</label>
			<select name="groupId" id="groupId" bind:value={selectedGroupId} required class="w-full border p-2 rounded">
				<option value="">Select a group</option>
				{#each data.groups as group}
					<option value={group.id}>{group.name}</option>
				{:else}
					<option disabled>No groups available</option>
				{/each}
			</select>
		</div>

		<div>
			<label for="title" class="block text-sm font-medium">Title</label>
			<input type="text" name="title" id="title" bind:value={title} placeholder="Lunch, Rent, etc." required class="w-full border p-2 rounded" />
		</div>

		<div>
			<label for="amount" class="block text-sm font-medium">Amount</label>
			<input type="number" step="0.01" name="amount" id="amount" bind:value={amount} required class="w-full border p-2 rounded" />
		</div>

		<div>
			<label for="paidBy" class="block text-sm font-medium">Paid By</label>
			<select name="paidBy" id="paidBy" required class="w-full border p-2 rounded">
				{#each members as member}
					<option value={member.id}>{member.name}</option>
				{/each}
			</select>
		</div>

		<div class="flex gap-4 items-center">
			<button type="button" onclick={takePhoto} disabled={isProcessingOCR} class="flex-1 border p-2 rounded flex items-center justify-center gap-2 disabled:opacity-50">
				{isProcessingOCR ? 'Processing...' : '📷 Take Receipt'}
			</button>
			{#if receiptUri}
				<span class="text-xs text-green-600 font-medium">Receipt Processed</span>
			{/if}
		</div>

		<div>
			<label for="expenseDate" class="block text-sm font-medium">Date</label>
			<input type="date" name="expenseDate" id="expenseDate" bind:value={expenseDate} required class="w-full border p-2 rounded" />
		</div>

		<button type="submit" class="bg-primary text-primary-foreground w-full py-3 rounded-xl font-bold shadow-lg">
			Save Expense
		</button>
	</form>
</div>
