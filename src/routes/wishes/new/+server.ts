import { json } from '@sveltejs/kit';
import { asc, gt } from 'drizzle-orm';
import { db } from '#lib/server/db/index.js';
import { wish } from '#lib/server/db/schema.js';
import type { RequestHandler } from './$types';

/** Letters written after the one with id `after`. A few at a time; the next check gets the rest. */
export const GET: RequestHandler = async ({ url }) => {
	const after = url.searchParams.get('after') ?? '';
	if (!/^\d{1,9}$/.test(after)) return json([], { status: 400 });

	// Only id and text leave the server; name and contact are private.
	const letters = await db
		.select({ id: wish.id, text: wish.wish })
		.from(wish)
		.where(gt(wish.id, Number(after)))
		.orderBy(asc(wish.id))
		.limit(5);
	return json(letters, { headers: { 'cache-control': 'no-store' } });
};
