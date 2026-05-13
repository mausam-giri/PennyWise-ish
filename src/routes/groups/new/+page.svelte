<script lang="ts">
	let { form } = $props();
</script>

<div class="p-4 max-w-md mx-auto">
	<h1 class="text-2xl font-bold mb-4">Create New Group</h1>
	<form method="POST" class="space-y-4">
		<div>
			<label for="name" class="block text-sm font-medium">Group Name</label>
			<input type="text" name="name" id="name" required class="w-full border p-2 rounded" />
		</div>
		<button type="submit" class="bg-primary text-primary-foreground w-full py-2 rounded">
			Create Group
		</button>
	</form>
</div>
