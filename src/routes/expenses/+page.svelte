<script lang="ts">
	let { data } = $props();
</script>

<div class="p-4 max-w-2xl mx-auto">
	<div class="flex justify-between items-center mb-6">
		<h1 class="text-2xl font-bold">All Expenses</h1>
		<a href="/expenses/new" class="bg-primary text-primary-foreground px-4 py-2 rounded">
			Add New
		</a>
	</div>

	<div class="space-y-4">
		{#each data.expenses as expense}
			<a href="/expenses/{expense.id}" class="block p-4 border rounded shadow-sm hover:bg-accent transition-colors">
				<div class="flex justify-between items-start">
					<div>
						<div class="font-bold">{expense.title}</div>
						<div class="text-sm text-muted-foreground">{expense.group_name} • {expense.expense_date}</div>
					</div>
					<div class="text-lg font-semibold">
						{expense.amount} {expense.currency}
					</div>
				</div>
			</a>
		{/each}
		{#if data.expenses.length === 0}
			<p class="text-muted-foreground text-center py-10">No expenses found.</p>
		{/if}
	</div>
</div>
