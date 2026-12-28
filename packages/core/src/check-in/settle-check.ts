/**
 * Checks the "Help me settle" routing against the live library: for each of the 13 feelings (and
 * "Not sure"), are Caroline's two Somatic Cards or PowerDrops there, published, and openable, and
 * what does a member actually get on the app and the website, paid and free?
 *
 * "What a member gets" is the real `pickSettleItems` with no answer-based fallback, so it shows what
 * Caroline's picks and the pattern tags alone deliver. In the live app an empty slot is then filled from
 * the answer's usual suggestions, so a member is never shown nothing, but they are shown something
 * Caroline did not choose for that feeling.
 */
import { pickSettleItems, type FollowUpCandidate, type SettleFollowUp } from './follow-up';
import type { FollowUpPick, FollowUpRouting, ProtectionPatternId } from './follow-up-routing';

export type SettleSurface = 'app' | 'web';
export type SettleTier = 'paid' | 'free';

export type SettleProblem = {
  code: 'missing' | 'web-fallback-missing' | 'locked-for-free' | 'not-as-chosen' | 'fewer-than-two';
  message: string;
};

export type SettleRouteCheck = {
  /** `not-sure`, or the pattern id (the team's name; never shown to members). */
  route: 'not-sure' | ProtectionPatternId;
  /** The plain words a member picks ("Not sure, just suggest something" for not-sure). */
  memberText: string;
  listed: { kind: FollowUpPick['kind']; slug: string; found: boolean; isFree: boolean | null }[];
  /** What a member gets, by surface and tier: slugs in order. */
  shown: Record<`${SettleSurface}-${SettleTier}`, string[]>;
  problems: SettleProblem[];
};

const COMBOS: { surface: SettleSurface; tier: SettleTier }[] = [
  { surface: 'app', tier: 'paid' },
  { surface: 'app', tier: 'free' },
  { surface: 'web', tier: 'paid' },
  { surface: 'web', tier: 'free' },
];

/**
 * `candidates` are the published Somatic Cards and PowerDrops as the follow-up loads them.
 */
export function checkSettleRouting<T extends FollowUpCandidate>(
  routing: FollowUpRouting,
  candidates: readonly T[],
  options: { userKey?: string; dayKey?: string } = {},
): SettleRouteCheck[] {
  const find = (pick: { kind: string; slug: string }) =>
    candidates.find((c) => c.kind === pick.kind && c.slug === pick.slug);
  const routes: {
    route: SettleRouteCheck['route'];
    memberText: string;
    picks: FollowUpPick[];
    followUp: SettleFollowUp;
  }[] = [
    {
      route: 'not-sure',
      memberText: routing.notSureLabel,
      picks: routing.notSure,
      followUp: { v: 1, path: 'unsure' },
    },
    ...routing.patterns.map((p) => ({
      route: p.id,
      memberText: p.memberText,
      picks: p.picks,
      followUp: { v: 1, path: 'pattern', pattern: p.id } as SettleFollowUp,
    })),
  ];

  return routes.map(({ route, memberText, picks, followUp }) => {
    const problems: SettleProblem[] = [];
    const listed = picks.map((pick) => {
      const item = find(pick);
      if (!item)
        problems.push({
          code: 'missing',
          message: `${pick.kind === 'powerDrop' ? 'PowerDrop' : 'Somatic Card'} "${pick.slug}" is not published (or does not exist).`,
        });
      else if (!item.isFree)
        problems.push({
          code: 'locked-for-free',
          message: `${pick.kind === 'powerDrop' ? 'PowerDrop' : 'Somatic Card'} "${pick.slug}" is paid, so free members get something else in its place.`,
        });
      if (pick.kind === 'powerDrop') {
        if (!pick.webFallback)
          problems.push({
            code: 'web-fallback-missing',
            message: `PowerDrop "${pick.slug}" has no Somatic Card to show on the website instead.`,
          });
        else if (!find(pick.webFallback))
          problems.push({
            code: 'web-fallback-missing',
            message: `The website's stand-in card "${pick.webFallback.slug}" for PowerDrop "${pick.slug}" is not published.`,
          });
      }
      return {
        kind: pick.kind,
        slug: pick.slug,
        found: item !== undefined,
        isFree: item?.isFree ?? null,
      };
    });

    const shown = {} as SettleRouteCheck['shown'];
    for (const { surface, tier } of COMBOS) {
      const items = pickSettleItems({
        routing,
        followUp,
        candidates,
        fallback: [],
        freeOnly: tier === 'free',
        surface,
        userKey: options.userKey ?? 'settle-check',
        dayKey: options.dayKey ?? '2027-01-01',
      });
      shown[`${surface}-${tier}`] = items.map((i) => i.slug);
      const expected = picks.map((p) =>
        surface === 'web' && p.kind === 'powerDrop' ? p.webFallback?.slug : p.slug,
      );
      const label = `${surface === 'app' ? 'App' : 'Website'}, ${tier} member`;
      if (items.length < 2)
        problems.push({
          // Paid cards stay closed to free members, so for them this is by design.
          code: tier === 'free' ? 'not-as-chosen' : 'fewer-than-two',
          message: `${label}: only ${items.length} of Caroline's two (the rest is filled from the usual suggestions for the answer).`,
        });
      else if (items.some((i, n) => i.slug !== expected[n]))
        problems.push({
          code: 'not-as-chosen',
          message: `${label}: gets ${items.map((i) => i.slug).join(' + ')} instead of Caroline's ${expected.map((s) => s ?? '(none)').join(' + ')}.`,
        });
    }
    return { route, memberText, listed, shown, problems };
  });
}
