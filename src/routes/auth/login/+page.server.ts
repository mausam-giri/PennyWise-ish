import { error, redirect } from '@sveltejs/kit';
import type { Actions } from './$types';

export const actions: Actions = {
	login: async ({ request, locals, url }) => {
		const formData = await request.formData();
		const email = formData.get('email') as string;
		const password = formData.get('password') as string;

		const { error: authError } = await locals.supabase.auth.signInWithPassword({
			email,
			password
		});

		if (authError) {
			throw error(400, authError.message);
		}

		const redirectTo = url.searchParams.get('redirectTo') || '/';
		throw redirect(303, redirectTo);
	},
	google: async ({ locals, url }) => {
		const { data, error: authError } = await locals.supabase.auth.signInWithOAuth({
			provider: 'google',
			options: {
				redirectTo: `${url.origin}/auth/callback`
			}
		});

		if (authError) {
			throw error(400, authError.message);
		}

		throw redirect(303, data.url);
	}
};
