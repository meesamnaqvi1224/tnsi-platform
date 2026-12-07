/** Lowest check-in answer for which the "members-only match" line may be shown (answers 1-2 never get an upsell). */
export const LOCKED_MATCH_MIN_ANSWER = 3;

/**
 * The decision behind the quiet "members-only" line, pure so it is easy to test: a free member's real
 * suggestion is free, and this is the one paid practice that would have matched best. Never after a low
 * answer (1-2): someone who has just said they are overwhelmed or unsettled is given a free practice and
 * nothing else. `null` when the answer is low, there is no best match, it is already free, or it is the same
 * practice the member was already given.
 */
export function decideLockedMatch<T extends { id: string; isFree: boolean }>(input: {
  capacityScore: number;
  best: T | null;
  freePrimaryId: string | null;
}): T | null {
  if (input.capacityScore < LOCKED_MATCH_MIN_ANSWER) return null;
  const { best } = input;
  if (!best || best.isFree || best.id === input.freePrimaryId) return null;
  return best;
}
