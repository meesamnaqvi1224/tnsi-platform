import { and, count, countDistinct, eq, gte, inArray, ne, isNotNull } from 'drizzle-orm';
import { checkIns, db, entitlements, trialClaims } from '@tnsi/db';
import type { MembersSummary } from './types';

/**
 * The "Members" card, shown only once the launch date has arrived. Counts only: nothing here
 * reads, returns or logs a name or an email.
 *
 * - trials: free trials started (one row per person in `trial_claims`).
 * - conversion: of those people, the share now on a paid plan (percent, whole number).
 * - active: members with at least one check-in in the last 7 days.
 *
 * If the database cannot be read the card simply stays empty (the page never fails over it).
 */
export async function loadMembersSummary(now: Date = new Date()): Promise<MembersSummary> {
  try {
    const weekAgo = new Date(now.getTime() - 7 * 864e5);
    const [[trialRow], [paidRow], [activeRow]] = await Promise.all([
      db.select({ n: count() }).from(trialClaims),
      db
        .select({ n: countDistinct(entitlements.userId) })
        .from(entitlements)
        .innerJoin(trialClaims, eq(trialClaims.userId, entitlements.userId))
        .where(
          and(
            ne(entitlements.tier, 'free'),
            isNotNull(entitlements.stripeSubscriptionId),
            inArray(entitlements.status, ['active', 'past_due']),
          ),
        ),
      db
        .select({ n: countDistinct(checkIns.userId) })
        .from(checkIns)
        .where(gte(checkIns.createdAt, weekAgo)),
    ]);
    const trials = Number(trialRow?.n ?? 0);
    const paid = Number(paidRow?.n ?? 0);
    return {
      trials,
      conversion: trials > 0 ? Math.round((paid / trials) * 100) : 0,
      active: Number(activeRow?.n ?? 0),
    };
  } catch {
    return {};
  }
}
