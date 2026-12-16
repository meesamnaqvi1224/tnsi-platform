/**
 * What a practice needs before the daily recommendation can use it properly. One place for the rules,
 * used by the Studio (so an editor sees the problem before publishing) and by
 * `scripts/content-check.ts` (which also catches anything written by a script, where Studio
 * validation does not run).
 *
 * - Tags are the five Human Expansion Theory Developmental Conditions and nothing else. The FIRST is
 *   the practice's main condition; that is what the recommendation ranks it by. A published practice
 *   with no condition is never recommended, silently.
 * - Every practice is set free or paid (rule from 12 Dec 2026).
 *
 * Whether an exercise is a reflection tool is not repeated here: its own exercise document records it
 * (`guidedExercise.kind`), and `scripts/content-check.ts` checks the exercise exists and is published.
 *
 * The condition list must match `HET_CONDITIONS` in @tnsi/core (a test in core checks this).
 */

export const PRACTICE_CONDITIONS = [
  'Safety',
  'Capacity',
  'Availability',
  'Expansion',
  'Participation',
] as const;

export type PracticeRuleInput = {
  status?: string | null;
  tags?: readonly unknown[] | null;
  freeAccess?: boolean | null;
};

/** The interactive practices that are their own component rather than an exercise. */
export const INTERACTIVE_KEYS = ['the-return-path', '90-second-reset', 'the-empty-chair'] as const;

const EXERCISE_KEY = /^exercise:[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Why an interactive practice's key cannot open anything, or `null` when it is well formed. */
export function interactiveKeyProblem(key: string): string | null {
  if ((INTERACTIVE_KEYS as readonly string[]).includes(key) || EXERCISE_KEY.test(key)) return null;
  return `Use ${INTERACTIVE_KEYS.join(', ')}, or exercise:<the exercise slug> (lower case, hyphens).`;
}

/** Problems with the tags themselves, published or not. */
export function practiceTagProblems(tags: readonly unknown[] | null | undefined): string[] {
  const problems: string[] = [];
  const list = tags ?? [];
  const unknown = list.filter(
    (t) => typeof t !== 'string' || !(PRACTICE_CONDITIONS as readonly string[]).includes(t),
  );
  if (unknown.length > 0)
    problems.push(
      `Tags must be Developmental Conditions (${PRACTICE_CONDITIONS.join(', ')}); not: ${unknown.map(String).join(', ')}.`,
    );
  if (new Set(list).size !== list.length) problems.push('A condition is listed twice.');
  return problems;
}

/** Everything that stops a practice from being recommended properly once published. */
export function practicePublishProblems(doc: PracticeRuleInput): string[] {
  const problems = practiceTagProblems(doc.tags);
  if (doc.status !== 'published') return problems;
  if ((doc.tags ?? []).length === 0)
    problems.push(
      'A published practice needs at least one Developmental Condition; without one it is never recommended.',
    );
  if (typeof doc.freeAccess !== 'boolean')
    problems.push('Set "Free for all members" on or off: every practice is free or paid.');
  return problems;
}
