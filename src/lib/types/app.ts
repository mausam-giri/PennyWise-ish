import type { Group, User, Expense } from '$lib/types/db';

export interface GroupWithDetails extends Group {
	members: (User & { role: string; status: string })[];
	expenses: Expense[];
}

export interface Balance {
	id: number;
	name: string;
	balance: number;
}
