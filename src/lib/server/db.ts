import type { D1Database } from '@cloudflare/workers-types';

export const db = {
	async query<T>(d1: D1Database, sql: string, params: any[] = []) {
		return await d1.prepare(sql).bind(...params).all<T>();
	},
	async get<T>(d1: D1Database, sql: string, params: any[] = []) {
		return await d1.prepare(sql).bind(...params).first<T>();
	},
	async execute(d1: D1Database, sql: string, params: any[] = []) {
		return await d1.prepare(sql).bind(...params).run();
	}
};
