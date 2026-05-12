<script lang="ts">
	let { form } = $props();
</script>

<div class="p-4 max-w-md mx-auto space-y-6 pt-20">
	<div class="text-center">
		<h1 class="text-3xl font-bold">Welcome Back</h1>
		<p class="text-muted-foreground">Sign in to your account</p>
	</div>

	<form method="POST" action="?/login" class="space-y-4">
		<div>
			<label for="email" class="block text-sm font-medium">Email</label>
			<input type="email" name="email" id="email" required class="w-full border p-2 rounded" />
		</div>
		<div>
			<label for="password" class="block text-sm font-medium">Password</label>
			<input type="password" name="password" id="password" required class="w-full border p-2 rounded" />
		</div>
		<button type="submit" class="bg-primary text-primary-foreground w-full py-2 rounded font-bold">
			Sign In
		</button>
	</form>

	<div class="relative">
		<div class="absolute inset-0 flex items-center"><span class="w-full border-t"></span></div>
		<div class="relative flex justify-center text-xs uppercase">
			<span class="bg-background px-2 text-muted-foreground">Or continue with</span>
		</div>
	</div>

	<form method="POST" action="?/google">
		<button type="submit" class="w-full border py-2 rounded font-bold flex items-center justify-center gap-2">
			Google
		</button>
	</form>
</div>
