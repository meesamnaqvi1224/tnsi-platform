import { z } from '@tnsi/validation';
import { appWaitlist, type DB } from '@tnsi/db';
import { appWaitlistPayload, enqueueCrmEvent } from '@/lib/crm-outbox';

/** Where on the site a sign-up came from. */
export const WAITLIST_SOURCES = ['sales_page', 'ad_landing'] as const;
export type WaitlistSource = (typeof WAITLIST_SOURCES)[number];

const MAX_EMAIL_LENGTH = 254;

/** Trimmed and lower-cased: the form of the address the list is de-duplicated on. */
export function normaliseWaitlistEmail(email: string): string {
  return email.normalize('NFKC').trim().toLowerCase();
}

export const waitlistRequestSchema = z.object({
  email: z
    .string()
    .transform(normaliseWaitlistEmail)
    .pipe(z.string().max(MAX_EMAIL_LENGTH).email()),
  source: z.enum(WAITLIST_SOURCES).default('sales_page'),
  /** Honeypot: a real visitor never sees or fills this field. */
  website: z.string().max(0).optional(),
});

export type WaitlistRequest = z.infer<typeof waitlistRequestSchema>;

export interface JoinResult {
  /** False when this address was already on the list (nothing was written). */
  created: boolean;
  /** The CRM outbox row to try delivering straight away, for a new sign-up only. */
  outboxId: string | null;
}

/**
 * Adds an address to the launch list: one row with a timestamp, and - in the SAME
 * transaction - the CRM outbox row that mirrors it to Flowi, so neither can exist
 * without the other. A repeat sign-up is a harmless no-op that the caller answers
 * exactly like a first one (so the form cannot be used to find out who is on the list).
 */
export async function joinWaitlist(
  database: Pick<DB, 'transaction'>,
  input: { email: string; source: WaitlistSource },
): Promise<JoinResult> {
  return database.transaction(async (tx) => {
    const inserted = await tx
      .insert(appWaitlist)
      .values({ email: input.email, source: input.source })
      .onConflictDoNothing({ target: appWaitlist.email })
      .returning({ id: appWaitlist.id });
    if (inserted.length === 0) return { created: false, outboxId: null };
    const outboxId = await enqueueCrmEvent(tx, {
      kind: 'app_waitlist',
      email: input.email,
      payload: appWaitlistPayload(),
    });
    return { created: true, outboxId };
  });
}
