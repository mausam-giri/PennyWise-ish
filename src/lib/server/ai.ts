import OpenAI from 'openai';
import { OPENAI_API_KEY } from '$env/static/private';
import { db } from './db';
import type { D1Database } from '@cloudflare/workers-types';

const openai = new OpenAI({ apiKey: OPENAI_API_KEY });

export async function getExpenseSummary(d1: D1Database, userId: string, expenses: any[]) {
	// Check usage limit
	const usage = await db.get(d1, 'SELECT * FROM ai_usage WHERE user_id = ?', [userId]);
	if (usage && (usage as any).summary_count >= 10 && !(usage as any).premium_enabled) {
		return { error: 'Limit reached' };
	}

	const prompt = `Summarize these expenses and provide 3 saving suggestions: ${JSON.stringify(expenses)}`;

	const response = await openai.chat.completions.create({
		model: 'gpt-4o-mini',
		messages: [{ role: 'user', content: prompt }]
	});

	// Increment usage
	if (usage) {
		await db.execute(d1, 'UPDATE ai_usage SET summary_count = summary_count + 1 WHERE user_id = ?', [userId]);
	} else {
		await db.execute(d1, 'INSERT INTO ai_usage (user_id, summary_count) VALUES (?, 1)', [userId]);
	}

	return { summary: response.choices[0].message.content };
}
