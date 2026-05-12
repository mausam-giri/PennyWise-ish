<script lang="ts">
	import { Plus, CreditCard, Users, ArrowUpRight, ArrowDownLeft } from 'lucide-svelte';
	let { data } = $props();
</script>

<div class="p-4 max-w-4xl mx-auto space-y-6">
	{#if !data.user}
		<div class="text-center py-20">
			<h1 class="text-4xl font-extrabold mb-4">Track Expenses Effortlessly</h1>
			<p class="text-xl text-muted-foreground mb-8">Fast, Edge-first, PWA.</p>
			<a href="/auth/login" class="bg-primary text-primary-foreground px-8 py-3 rounded-full font-bold text-lg">
				Get Started
			</a>
		</div>
	{:else}
		<header class="flex justify-between items-center">
			<div>
				<h1 class="text-2xl font-bold">Dashboard</h1>
				<p class="text-sm text-muted-foreground">Welcome back!</p>
			</div>
			<a href="/expenses/new" class="bg-primary text-primary-foreground p-3 rounded-full shadow-lg">
				<Plus class="w-6 h-6" />
			</a>
		</header>

		<section class="grid grid-cols-1 md:grid-cols-3 gap-4">
			<div class="p-6 border rounded-2xl bg-card shadow-sm">
				<div class="text-sm text-muted-foreground mb-1">Total Contribution</div>
				<div class="text-3xl font-bold">₹{data.totalSpent.toFixed(2)}</div>
			</div>
		</section>

		<section class="space-y-4">
			<h2 class="text-xl font-bold flex items-center gap-2">
				<Users class="w-5 h-5" /> Your Groups
			</h2>
			<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
				{#each data.balances as group}
					<a href="/groups/{group.id}" class="p-4 border rounded-2xl flex justify-between items-center hover:bg-accent">
						<span class="font-medium">{group.name}</span>
						<span class={group.balance >= 0 ? 'text-green-600' : 'text-red-600'}>
							{group.balance >= 0 ? '+' : ''}{group.balance.toFixed(2)}
						</span>
					</a>
				{/each}
				<a href="/groups/new" class="p-4 border border-dashed rounded-2xl flex justify-center items-center text-muted-foreground hover:bg-accent">
					+ Create New Group
				</a>
			</div>
		</section>

		<section class="space-y-4">
			<h2 class="text-xl font-bold flex items-center gap-2">
				<CreditCard class="w-5 h-5" /> Recent Activity
			</h2>
			<div class="space-y-3">
				{#each data.recentExpenses as expense}
					<div class="flex justify-between items-center p-3 border-b">
						<div>
							<div class="font-medium">{expense.title}</div>
							<div class="text-xs text-muted-foreground">{expense.group_name} • {expense.expense_date}</div>
						</div>
						<div class="font-semibold">₹{expense.amount}</div>
					</div>
				{/each}
			</div>
		</section>

		<nav class="fixed bottom-0 left-0 right-0 bg-background border-t p-2 flex justify-around md:hidden">
			<a href="/" class="flex flex-col items-center p-2 text-primary">
				<CreditCard class="w-6 h-6" />
				<span class="text-[10px]">Home</span>
			</a>
			<a href="/expenses" class="flex flex-col items-center p-2 text-muted-foreground">
				<Plus class="w-6 h-6" />
				<span class="text-[10px]">Expenses</span>
			</a>
			<a href="/profile" class="flex flex-col items-center p-2 text-muted-foreground">
				<Users class="w-6 h-6" />
				<span class="text-[10px]">Profile</span>
			</a>
		</nav>
	{/if}
</div>
