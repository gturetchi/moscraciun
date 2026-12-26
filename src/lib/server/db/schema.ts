import { integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

export const wish = pgTable('wish', {
	id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
	wish: text('wish').notNull(),
	// Private: never send name or contact to the browser.
	name: text('name'),
	contact: text('contact'),
	locale: text('locale').notNull(),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});
