import { desc, eq } from 'drizzle-orm';
import { db } from '#lib/server/db/index.js';
import { wish } from '#lib/server/db/schema.js';
import type { PageServerLoad } from './$types';

// Only id and text leave the server; name and contact are private.
const visible = { id: wish.id, text: wish.wish };

export const load: PageServerLoad = async ({ url }) => {
	// Set after sending a letter, so the visitor sees their own first.
	const letter = url.searchParams.get('letter') ?? '';
	const id = /^\d{1,9}$/.test(letter) ? Number(letter) : 0;

	const [own, newest] = await Promise.all([
		id ? db.select(visible).from(wish).where(eq(wish.id, id)) : [],
		// ponytail: newest 200, paginate when the wall outgrows it
		db.select(visible).from(wish).orderBy(desc(wish.id)).limit(200)
	]);
	return {
		own: own.length > 0,
		wishes: [...own, ...newest.filter((other) => other.id !== own[0]?.id)]
	};
};
