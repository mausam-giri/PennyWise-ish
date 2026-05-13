import { db } from '$lib/server/db';
import type { PageServerLoad } from './$types';
import type { Expense } from '$lib/types/db';

export const load: PageServerLoad = async ({ locals, platform }) => {
	const { session, user } = await locals.safeGetSession();
	if (!user || !platform?.env.DB) return { user: null, session: null };

	const totalSpent = await db.get<{total: number}>(
		platform.env.DB,
		`SELECT SUM(share_amount) as total FROM expense_participants WHERE user_id = ?`,
		[user.id]
	);

	const recentExpenses = await db.query<Expense & { group_name: string }>(
		platform.env.DB,
		`SELECT e.*, g.name as group_name
         FROM expenses e
         JOIN group_members gm ON e.group_id = gm.group_id
         JOIN groups g ON e.group_id = g.id
         WHERE gm.user_id = ?
         ORDER BY e.expense_date DESC LIMIT 5`,
		[user.id]
	);

	const balances = await db.query<{id: number, name: string, balance: number}>(
		platform.env.DB,
		`SELECT g.id, g.name,
         (SELECT IFNULL(SUM(amount), 0) FROM expenses WHERE group_id = g.id AND paid_by = ?) -
         (SELECT IFNULL(SUM(share_amount), 0) FROM expense_participants ep JOIN expenses e ON ep.expense_id = e.id WHERE e.group_id = g.id AND ep.user_id = ?) as balance
         FROM groups g
         JOIN group_members gm ON g.id = gm.group_id
         WHERE gm.user_id = ?`,
		[user.id, user.id, user.id]
	);

	return {
		user,
		session,
		totalSpent: totalSpent?.total || 0,
		recentExpenses: recentExpenses.results,
		balances: balances.results
	};
};
