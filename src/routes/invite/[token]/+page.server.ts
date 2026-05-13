import { db } from '$lib/server/db';
import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import type { InviteLink } from '$lib/types/db';

export const load: PageServerLoad = async ({ params, locals, platform }) => {
	const { user } = await locals.safeGetSession();
	if (!user || !platform?.env.DB) throw redirect(303, `/auth/login?redirectTo=/invite/${params.token}`);

	const invite = await db.get<InviteLink>(platform.env.DB, 'SELECT * FROM invite_links WHERE token = ?', [params.token]);
	if (!invite || (invite.expires_at && new Date(invite.expires_at) < new Date())) {
		throw error(404, 'Invite link invalid or expired');
	}

	// Add user to group
	await db.execute(
		platform.env.DB,
		'INSERT OR IGNORE INTO group_members (group_id, user_id, role, status) VALUES (?, ?, ?, ?)',
		[invite.group_id, user.id, 'member', 'active']
	);

	throw redirect(303, `/groups/${invite.group_id}`);
};
