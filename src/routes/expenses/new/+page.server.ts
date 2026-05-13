import { db } from '$lib/server/db';
import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { z } from 'zod';
import type { Group, User } from '$lib/types/db';

const expenseSchema = z.object({
	groupId: z.coerce.number(),
	title: z.string().min(1),
	amount: z.coerce.number().positive(),
	paidBy: z.string(),
	expenseDate: z.string(),
	splitType: z.enum(['equal', 'manual']),
	category: z.string().optional(),
	description: z.string().optional(),
	receiptUrl: z.string().optional()
});

export const load: PageServerLoad = async ({ url, locals, platform }) => {
	const { session, user } = await locals.safeGetSession();
	if (!user || !platform?.env.DB) throw error(401, 'Unauthorized');

	const groupId = parseInt(url.searchParams.get('groupId') || '0');

	const groups = await db.query<Group>(
		platform.env.DB,
		'SELECT g.* FROM groups g JOIN group_members gm ON g.id = gm.group_id WHERE gm.user_id = ?',
		[user.id]
	);

	let members: User[] = [];
	if (groupId) {
		const result = await db.query<User>(
			platform.env.DB,
			'SELECT u.* FROM users u JOIN group_members gm ON u.id = gm.user_id WHERE gm.group_id = ?',
			[groupId]
		);
		members = result.results;
	}

	return {
		groups: groups.results,
		members,
		selectedGroupId: groupId,
		session
	};
};

export const actions: Actions = {
	default: async ({ request, locals, platform }) => {
		const { user } = await locals.safeGetSession();
		if (!user || !platform?.env.DB) throw error(401, 'Unauthorized');

		const formData = await request.formData();
		const data = Object.fromEntries(formData);
		const validated = expenseSchema.parse(data);

		const result = await platform.env.DB.prepare(
			`INSERT INTO expenses (group_id, created_by, paid_by, title, description, amount, expense_date, split_type, category, receipt_url)
				VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`
		).bind(
			validated.groupId,
			user.id,
			validated.paidBy,
			validated.title,
			validated.description || null,
			validated.amount,
			validated.expenseDate,
			validated.splitType,
			validated.category || null,
			validated.receiptUrl || null
		).run();

		const expenseId = (result.results[0] as any).id;

		const members = await db.query<{user_id: string}>(
			platform.env.DB,
			'SELECT user_id FROM group_members WHERE group_id = ?',
			[validated.groupId]
		);

		if (validated.splitType === 'equal') {
			const share = validated.amount / members.results.length;
			for (const member of members.results) {
				await db.execute(
					platform.env.DB,
					'INSERT INTO expense_participants (expense_id, user_id, share_amount) VALUES (?, ?, ?)',
					[expenseId, member.user_id, share]
				);
			}
		}

		throw redirect(303, `/groups/${validated.groupId}`);
	}
};
