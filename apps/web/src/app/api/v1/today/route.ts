/**
 * Standalone public API surface for "today's" check-in + practices,
 * mirroring `lib/check-ins.ts`'s `getTodayCheckIn` and
 * `lib/practices.ts`'s `getTodayPractice`. Not currently called by this
 * app's own UI — Dashboard Home queries Postgres directly via those lib
 * functions instead — so this exists for a future external/mobile client
 * rather than this web app itself. Kept, not removed, in case one already
 * depends on it.
 */
import { requireMemberAccess, memberAccessErrorResponse } from '@/lib/auth-api';
import { db, checkIns, practices, practiceCompletions } from '@tnsi/db';
import { eq, and, inArray, gte, lte, desc } from 'drizzle-orm';
import { success } from '@/lib/api-response';
import {
  getLockedMatch,
  getRecommendedPractices,
  getPracticeProgressSummary,
} from '@/lib/practices';
import { getHetSuggestions } from '@/lib/het-suggestions';
import { everyCheckInDrives, toPublicCheckIn } from '@/lib/check-ins';
import { contentAccessFor, withPracticeAccess } from '@/lib/membership';

export const runtime = 'nodejs';

export async function GET() {
  let user;
  try {
    user = await requireMemberAccess();
  } catch (err) {
    return memberAccessErrorResponse(err);
  }

  const access = contentAccessFor(user.entitlements);
  // When paid practices are locked for this member, don't recommend one.
  const freeOnly = access.gatingActive && !access.membership.hasPaidAccess;

  const today = new Date();
  const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);

  // Get today's check-in
  const todayCheckIn = await db
    .select()
    .from(checkIns)
    .where(
      and(
        eq(checkIns.userId, user.id),
        gte(checkIns.completedAt, startOfDay),
        lte(checkIns.completedAt, endOfDay),
        // Today's primary check-in only; additional check-ins never stand in for it. When every check-in
        // drives the suggestions, today's check-in is the latest one, primary or not.
        ...(everyCheckInDrives() ? [] : [eq(checkIns.isPrimary, true)]),
      ),
    )
    .orderBy(desc(checkIns.completedAt), desc(checkIns.id))
    .limit(1);

  // Get recent practices (published, ordered by category and difficulty)
  const recentPractices = await db
    .select()
    .from(practices)
    .where(eq(practices.isPublished, true))
    .orderBy(practices.category, practices.difficulty)
    .limit(10);

  // Get user's practice completions for today's practices. Practice
  // History (see practice_completions's own schema comment) means a
  // practice can now have many rows for this user, not just one - ordered
  // by lastPlayedAt desc so the loop below keeps only the FIRST (i.e.
  // most recently touched) row it sees per practiceId, the same
  // "current session" definition getPracticeCompletion uses.
  const practiceIds = recentPractices.map((p) => p.id);
  const completions =
    practiceIds.length > 0
      ? await db
          .select()
          .from(practiceCompletions)
          .where(
            and(
              eq(practiceCompletions.userId, user.id),
              inArray(practiceCompletions.practiceId, practiceIds),
            ),
          )
          .orderBy(desc(practiceCompletions.lastPlayedAt))
      : [];

  const completionsMap = new Map<string, (typeof completions)[number]>();
  for (const c of completions) {
    if (!completionsMap.has(c.practiceId)) completionsMap.set(c.practiceId, c);
  }

  const practicesWithProgress = recentPractices.map((practice) => {
    const completion = completionsMap.get(practice.id);
    return {
      ...withPracticeAccess(practice, access),
      progress: completion
        ? {
            progressPct: completion.progressPct,
            positionSeconds: completion.positionSeconds,
            completed: completion.completed,
            completedAt: completion.completedAt,
            playCount: completion.playCount,
            lastPlayedAt: completion.lastPlayedAt,
          }
        : null,
    };
  });

  // "Today's recommended practice" — deterministic content routing from the
  // user's latest capacity check-in (see lib/practices.ts's
  // getRecommendedPractice), not the display-order pick above. Genuinely
  // independent of `recentPractices`: the recommended category may not be
  // among the first 10 practices in category/difficulty order, so this is
  // its own lookup, not a re-slice of `practicesWithProgress`.
  const {
    primary: guidedPractice,
    alternative: alternativeRecommendation,
    condition: recommendedCondition,
  } = await getRecommendedPractices(user.id, { freeOnly });
  const progressSummary = await getPracticeProgressSummary(user.id);
  // A free member's real suggestion is free; this is the one members-only match, for a quiet line (answers 3-5 only).
  const lockedMatchPractice = freeOnly ? await getLockedMatch(user.id) : null;
  // The wider library for this moment: a PowerDrop and a Somatic Card alongside the guided practice (additive).
  const { today: lowAnswerToday, ...suggestions } = await getHetSuggestions(user.id, {
    freeOnly,
    practice: guidedPractice,
  });
  // For the two lowest answers Today's Practice comes from a wider pool. When that is a guided practice it
  // is the one sent here, so the app can show its artwork and length; otherwise the app leads with `suggestions`.
  const recommendedPractice = lowAnswerToday?.practice ?? guidedPractice;
  let todayPractice = null;
  if (recommendedPractice) {
    const existingCompletion = completionsMap.get(recommendedPractice.id);
    const completion =
      existingCompletion ??
      (
        await db
          .select()
          .from(practiceCompletions)
          .where(
            and(
              eq(practiceCompletions.userId, user.id),
              eq(practiceCompletions.practiceId, recommendedPractice.id),
            ),
          )
          .orderBy(desc(practiceCompletions.lastPlayedAt))
          .limit(1)
      )[0];

    todayPractice = {
      ...withPracticeAccess(recommendedPractice, access),
      progress: completion
        ? {
            progressPct: completion.progressPct,
            positionSeconds: completion.positionSeconds,
            completed: completion.completed,
            completedAt: completion.completedAt,
            playCount: completion.playCount,
            lastPlayedAt: completion.lastPlayedAt,
          }
        : null,
    };
  }

  return success({
    date: startOfDay.toISOString().split('T')[0],
    checkIn: todayCheckIn[0] ? toPublicCheckIn(todayCheckIn[0]) : null,
    practices: practicesWithProgress,
    todayPractice,
    // The Human Expansion Theory condition the primary pick answers to (additive; null when nothing is recommended).
    recommendedCondition: recommendedCondition ?? null,
    // One optional alternative, the next best match (see getRecommendedPractices).
    alternativePractice: alternativeRecommendation
      ? withPracticeAccess(alternativeRecommendation, access)
      : null,
    // Mixed suggestions across guided practices, PowerDrops and Somatic Cards, brief items first for a lower answer.
    suggestions,
    // Observable engagement only (completed sessions, latest one), for Home's progress widget.
    progressSummary,
    // Additive: the best members-only match for free members, or null (see getLockedMatch).
    lockedMatch: lockedMatchPractice
      ? { id: lockedMatchPractice.id, title: lockedMatchPractice.title }
      : null,
  });
}
