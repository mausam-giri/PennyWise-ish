export interface User {
	id: string;
	name: string;
	email: string;
	avatar_url?: string;
	created_at: string;
}

export interface Group {
	id: number;
	name: string;
	created_by: string;
	created_at: string;
}

export interface GroupMember {
	id: number;
	group_id: number;
	user_id: string;
	role: 'owner' | 'member';
	status: 'active' | 'invited' | 'disabled';
	joined_at: string;
}

export interface InviteLink {
	id: string;
	group_id: number;
	token: string;
	expires_at?: string;
	created_by: string;
	created_at: string;
}

export interface Expense {
	id: number;
	group_id: number;
	created_by: string;
	paid_by: string;
	title: string;
	description?: string;
	amount: number;
	currency: string;
	category?: string;
	receipt_url?: string;
	expense_date: string;
	split_type: 'equal' | 'manual';
	created_at: string;
}

export interface ExpenseParticipant {
	id: number;
	expense_id: number;
	user_id: string;
	share_amount: number;
}

export interface AIUsage {
	id: number;
	user_id: string;
	summary_count: number;
	premium_enabled: boolean;
	updated_at: string;
}
