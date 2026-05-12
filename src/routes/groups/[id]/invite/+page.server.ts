import { db } from '$lib/server/db';
import { error } from '@sveltejs/kit';
import type { Actions } from './$types';
import type { GroupMember } from '$lib/types/db';

export const actions: Actions = {
	createInvite: async ({ params, locals, platform }) => {
		const { user } = await locals.safeGetSession();
		if (!user || !platform?.env.DB) throw error(401, 'Unauthorized');

		const groupId = parseInt(params.id);

		// Check if user is owner
		const membership = await db.get<GroupMember>(platform.env.DB,
			'SELECT role FROM group_members WHERE group_id = ? AND user_id = ?',
			[groupId, user.id]
		);
		if (!membership || membership.role !== 'owner') throw error(403, 'Forbidden');

		const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
		const id = crypto.randomUUID();

		await db.execute(
			platform.env.DB,
			'INSERT INTO invite_links (id, group_id, token, created_by) VALUES (?, ?, ?, ?)',
			[id, groupId, token, user.id]
		);

		return { token };
	}
};
