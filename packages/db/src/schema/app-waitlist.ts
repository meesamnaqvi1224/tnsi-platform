import { pgTable, uuid, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

/**
 * Email addresses people leave on the TNSI app sales page while it is in
 * "waitlist" state (before the store listings are live).
 *
 * One row per address: `email_key` is the trimmed, lower-cased address, and the
 * unique index makes a repeat sign-up a no-op (`ON CONFLICT DO NOTHING`) that the
 * page still answers with the same thank-you. `created_at` is when they first
 * joined. This is a mailing list, not an account: it has no link to `users` and
 * grants nothing. Each new row is also queued to the CRM (kind `app_signup`) in the
 * same transaction - see lib/crm-outbox.ts. Never log the address.
 */
export const appWaitlist = pgTable(
  'app_waitlist',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),

    email: text('email').notNull(),

    /** Where on the site they signed up: `sales_page` or `ad_landing`. */
    source: text('source').notNull().default('sales_page'),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    uqAppWaitlistEmail: uniqueIndex('uq_app_waitlist_email').on(table.email),
  }),
);

export type AppWaitlistEntry = typeof appWaitlist.$inferSelect;
export type NewAppWaitlistEntry = typeof appWaitlist.$inferInsert;
