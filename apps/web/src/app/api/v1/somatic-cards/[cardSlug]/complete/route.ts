/**
 * "I've done this" for a Somatic Card. Somatic Cards are not rows in `practices`, so they have their own
 * small event log (`somatic_card_completions`): one row per time a member marks a card done.
 *
 * - POST records one completion. A repeat within DUPLICATE_WINDOW_MS (a double tap, a network retry) is
 *   the same submission, so it is not recorded twice.
 * - GET says how many times the member has done this card and when they last did.
 *
 * Same `requireMemberAccess()` model as the other `/api/v1/somatic-cards*` routes; the card (and its
 * series) must be published.
 */
import { db, somaticCards, somaticSeries, somaticCardCompletions } from '@tnsi/db';
import { and, desc, eq, sql } from 'drizzle-orm';
import { requireMemberAccess, memberAccessErrorResponse } from '@/lib/auth-api';
import { somaticCardSlugParamSchema } from '@/lib/validation';
import { success, badRequest, notFound, membershipRequired } from '@/lib/api-response';
import { somaticCardAccessFor } from '@/lib/somatic-card-access';

export const runtime = 'nodejs';

/** A second completion this soon after the last is treated as the same one. */
const DUPLICATE_WINDOW_MS = 10_000;

interface RouteParams {
  params: Promise<{ cardSlug: string }>;
}

async function findPublishedCard(
  cardSlug: string,
): Promise<{ id: string; isFree: boolean; sanityId: string } | null> {
  const rows = await db
    .select({ id: somaticCards.id, isFree: somaticCards.isFree, sanityId: somaticCards.sanityId })
    .from(somaticCards)
    .innerJoin(somaticSeries, eq(somaticCards.seriesId, somaticSeries.id))
    .where(
      and(
        eq(somaticCards.slug, cardSlug),
        eq(somaticCards.status, 'published'),
        eq(somaticSeries.status, 'published'),
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}

async function summary(userId: string, cardId: string) {
  const [row] = await db
    .select({
      count: sql<number>`count(*)::int`,
      lastCompletedAt: sql<Date | null>`max(${somaticCardCompletions.completedAt})`,
    })
    .from(somaticCardCompletions)
    .where(
      and(eq(somaticCardCompletions.userId, userId), eq(somaticCardCompletions.cardId, cardId)),
    );
  return {
    completionCount: row?.count ?? 0,
    lastCompletedAt: row?.lastCompletedAt ? new Date(row.lastCompletedAt).toISOString() : null,
  };
}

export async function GET(_request: Request, { params }: RouteParams) {
  let user;
  try {
    user = await requireMemberAccess();
  } catch (err) {
    return memberAccessErrorResponse(err);
  }
  const parsed = somaticCardSlugParamSchema.safeParse(await params);
  if (!parsed.success) return badRequest('Invalid card slug');
  const card = await findPublishedCard(parsed.data.cardSlug);
  if (!card) return notFound('Card not found');
  return success(await summary(user.id, card.id));
}

export async function POST(_request: Request, { params }: RouteParams) {
  let user;
  try {
    user = await requireMemberAccess();
  } catch (err) {
    return memberAccessErrorResponse(err);
  }
  const parsed = somaticCardSlugParamSchema.safeParse(await params);
  if (!parsed.success) return badRequest('Invalid card slug');
  const card = await findPublishedCard(parsed.data.cardSlug);
  if (!card) return notFound('Card not found');
  // A Card this member cannot open cannot be recorded as done either (same rule as its detail route).
  if (!(await somaticCardAccessFor(user)).canOpen(card)) return membershipRequired();
  const cardId = card.id;

  const [latest] = await db
    .select({ completedAt: somaticCardCompletions.completedAt })
    .from(somaticCardCompletions)
    .where(
      and(eq(somaticCardCompletions.userId, user.id), eq(somaticCardCompletions.cardId, cardId)),
    )
    .orderBy(desc(somaticCardCompletions.completedAt))
    .limit(1);

  const now = new Date();
  if (!latest || now.getTime() - latest.completedAt.getTime() >= DUPLICATE_WINDOW_MS) {
    await db.insert(somaticCardCompletions).values({ userId: user.id, cardId });
  }

  return success(await summary(user.id, cardId));
}
