import { db } from '$lib/server/db';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import type { Group, GroupMember, Expense, User } from '$lib/types/db';

export const load: PageServerLoad = async ({ params, locals, platform }) => {
	const { user } = await locals.safeGetSession();
	if (!user || !platform?.env.DB) throw error(401, 'Unauthorized');

	const groupId = parseInt(params.id);

	const group = await db.get<Group>(platform.env.DB, 'SELECT * FROM groups WHERE id = ?', [groupId]);
	if (!group) throw error(404, 'Group not found');

	const members = await db.query<User & { role: string; status: string }>(
		platform.env.DB,
		`SELECT u.*, gm.role, gm.status
         FROM group_members gm
         JOIN users u ON gm.user_id = u.id
         WHERE gm.group_id = ?`,
		[groupId]
	);

	const expenses = await db.query<Expense>(
		platform.env.DB,
		'SELECT * FROM expenses WHERE group_id = ? ORDER BY expense_date DESC',
		[groupId]
	);

	return {
		group,
		members: members.results,
		expenses: expenses.results,
		session: (await locals.safeGetSession()).session
	};
};
