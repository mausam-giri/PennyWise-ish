import { db } from '$lib/server/db';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import type { Expense } from '$lib/types/db';

export const load: PageServerLoad = async ({ locals, platform }) => {
	const { session, user } = await locals.safeGetSession();
	if (!user || !platform?.env.DB) throw error(401, 'Unauthorized');

	const expenses = await db.query<Expense & { group_name: string }>(
		platform.env.DB,
		`SELECT e.*, g.name as group_name
         FROM expenses e
         JOIN group_members gm ON e.group_id = gm.group_id
         JOIN groups g ON e.group_id = g.id
         WHERE gm.user_id = ?
         ORDER BY e.expense_date DESC`,
		[user.id]
	);

	return {
		expenses: expenses.results,
		session
	};
};
