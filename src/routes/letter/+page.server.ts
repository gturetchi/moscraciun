import { fail, redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db/index.js';
import { wish } from '#lib/server/db/schema.js';
import { parseLetter } from '#lib/server/letter.js';
import { getLocale, localizeHref } from '#lib/paraglide/runtime.js';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ request }) => {
		const letter = parseLetter(await request.formData());
		if (!letter) return fail(400);

		let id: number;
		try {
			[{ id }] = await db
				.insert(wish)
				.values({ ...letter, locale: getLocale() })
				.returning({ id: wish.id });
		} catch (error) {
			// Drizzle's own message contains the whole letter; keep personal data out of the logs.
			const cause = error instanceof Error ? error.cause : undefined;
			console.error('Could not save a letter:', cause instanceof Error ? cause.message : 'unknown');
			return fail(500);
		}
		// The letters page shows this one first.
		redirect(303, `${localizeHref('/wishes')}?letter=${id}`);
	}
};
