import { db } from '$lib/server/db';
import { error, redirect } from '@sveltejs/kit';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ request, locals, platform }) => {
		const { user } = await locals.safeGetSession();
		if (!user || !platform?.env.DB) throw error(401, 'Unauthorized');

		const formData = await request.formData();
		const name = formData.get('name') as string;

		if (!name) throw error(400, 'Name is required');

		const result = await db.execute(
			platform.env.DB,
			'INSERT INTO groups (name, created_by) VALUES (?, ?) RETURNING id',
			[name, user.id]
		);

		const groupId = (result.results[0] as any).id;

		await db.execute(
			platform.env.DB,
			'INSERT INTO group_members (group_id, user_id, role, status) VALUES (?, ?, ?, ?)',
			[groupId, user.id, 'owner', 'active']
		);

		throw redirect(303, `/groups/${groupId}`);
	}
};
