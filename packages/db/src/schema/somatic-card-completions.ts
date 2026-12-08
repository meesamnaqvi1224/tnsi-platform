import { pgTable, uuid, timestamp, index } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { users } from './users';
import { somaticCards } from './somatic-cards';

/**
 * One row each time a member marks a Somatic Card as done ("I've done this"). Somatic Cards are not
 * rows in `practices`, so they cannot use `practice_completions`; this is the same event-per-session
 * idea without the playback fields a card has no use for. A pure event log: nothing is overwritten,
 * and a member can do a card as many times as they like. Removed with the member (and with the card).
 */
export const somaticCardCompletions = pgTable(
  'somatic_card_completions',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),

    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),

    cardId: uuid('card_id')
      .notNull()
      .references(() => somaticCards.id, { onDelete: 'cascade' }),

    completedAt: timestamp('completed_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    idxSomaticCardCompletionsUserCard: index('idx_somatic_card_completions_user_card').on(
      table.userId,
      table.cardId,
      table.completedAt,
    ),
  }),
);

export type SomaticCardCompletion = typeof somaticCardCompletions.$inferSelect;
export type NewSomaticCardCompletion = typeof somaticCardCompletions.$inferInsert;
