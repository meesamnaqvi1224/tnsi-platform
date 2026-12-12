import { contentAccessFor } from './membership';
import { getSuggestedOnLatestDay, getTodayCheckIn } from './check-ins';
import { getHetSuggestions } from './het-suggestions';
import { getRecommendedPractices } from './practices';
import type { SomaticCardAccess } from './somatic-card-api';

/**
 * Which Somatic Cards this member may open. Paid members open every Card; free members open the free
 * Cards (one per Series) plus any Card the engine is suggesting to them (owner decision, 12 Dec 2026:
 * the engine works for everyone, and what it suggests opens; browsing the library shows the rest as
 * Members). Only a free member's check pays for working out the suggestions.
 */
export async function somaticCardAccessFor(user: {
  id: string;
  entitlements: Parameters<typeof contentAccessFor>[0];
}): Promise<SomaticCardAccess> {
  const access = contentAccessFor(user.entitlements);
  const freeOnly = access.gatingActive && !access.membership.hasPaidAccess;
  if (!freeOnly) return access;
  const suggested = await getEngineSuggestedCardIds(user.id);
  return {
    canOpen: (card) =>
      access.canOpen(card) || (card.sanityId !== undefined && suggested.has(card.sanityId)),
  };
}

/**
 * The Sanity ids of the Cards the engine suggests to a free member today: what their check-ins today
 * recorded as shown, plus what it suggests at this moment on the app and the website (the same calls
 * Home makes). Only today's: Home shows suggestions only after today's check-in, so a card suggested
 * by an older check-in is locked again until the engine suggests it anew. Never throws: on failure
 * only the recorded ids count, and without a check-in today nothing extra opens.
 */
async function getEngineSuggestedCardIds(userId: string): Promise<Set<string>> {
  const today = await getTodayCheckIn(userId).catch(() => null);
  if (!today) return new Set();
  const ids = await getSuggestedOnLatestDay(userId).catch(() => new Set<string>());
  try {
    const { primary } = await getRecommendedPractices(userId, { freeOnly: true });
    for (const surface of ['app', 'web'] as const) {
      const { items } = await getHetSuggestions(userId, {
        freeOnly: true,
        practice: primary,
        surface,
      });
      for (const item of items) if (item.kind === 'somaticCard') ids.add(item.id);
    }
  } catch (error) {
    console.error('[somatic-card-access] could not work out the suggested cards:', error);
  }
  return ids;
}
