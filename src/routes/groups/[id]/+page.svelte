<script lang="ts">
	let { data } = $props();
</script>

<div class="p-4 max-w-2xl mx-auto">
	<div class="flex justify-between items-center mb-6">
		<h1 class="text-2xl font-bold">{data.group.name}</h1>
		<a href="/expenses/new?groupId={data.group.id}" class="bg-primary text-primary-foreground px-4 py-2 rounded">
			Add Expense
		</a>
	</div>

	<div class="grid grid-cols-1 md:grid-cols-2 gap-6">
		<section>
			<h2 class="text-xl font-semibold mb-3">Members</h2>
			<ul class="space-y-2">
				{#each data.members as member}
					<li class="flex items-center space-x-2 border-b py-2">
						<span class="font-medium">{member.name}</span>
						<span class="text-sm text-muted-foreground">({member.role})</span>
					</li>
				{/each}
			</ul>
		</section>

		<section>
			<h2 class="text-xl font-semibold mb-3">Recent Expenses</h2>
			<ul class="space-y-3">
				{#each data.expenses as expense}
					<li class="p-3 border rounded shadow-sm">
						<div class="flex justify-between font-medium">
							<span>{expense.title}</span>
							<span>{expense.amount} {expense.currency}</span>
						</div>
						<div class="text-sm text-muted-foreground">
							{expense.expense_date}
						</div>
					</li>
				{/each}
				{#if data.expenses.length === 0}
					<p class="text-muted-foreground">No expenses yet.</p>
				{/if}
			</ul>
		</section>
	</div>
</div>
