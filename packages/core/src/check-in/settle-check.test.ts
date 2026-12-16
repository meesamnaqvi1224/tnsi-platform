import { describe, expect, it } from 'vitest';
import { FOLLOW_UP_ROUTING, type FollowUpPick } from './follow-up-routing';
import type { FollowUpCandidate } from './follow-up';
import { checkSettleRouting } from './settle-check';

const routing = FOLLOW_UP_ROUTING!;

/** Every pick and every website stand-in in the routing, published and free. */
function fullLibrary(): FollowUpCandidate[] {
  const all: FollowUpPick[] = [...routing.notSure, ...routing.patterns.flatMap((p) => p.picks)];
  const items = new Map<string, FollowUpCandidate>();
  for (const pick of all) {
    items.set(`${pick.kind}:${pick.slug}`, {
      kind: pick.kind,
      slug: pick.slug,
      patterns: [],
      isFree: true,
    });
    if (pick.webFallback)
      items.set(`somaticCard:${pick.webFallback.slug}`, {
        kind: 'somaticCard',
        slug: pick.webFallback.slug,
        patterns: [],
        isFree: true,
      });
  }
  return [...items.values()];
}

const firstPowerDrop = [...routing.notSure, ...routing.patterns.flatMap((p) => p.picks)].find(
  (p) => p.kind === 'powerDrop' && p.webFallback,
);

describe('checkSettleRouting', () => {
  it('checks "Not sure" and all 13 feelings', () => {
    const result = checkSettleRouting(routing, fullLibrary());
    expect(result).toHaveLength(14);
    expect(result[0]!.route).toBe('not-sure');
  });

  it('finds nothing wrong when every pick is published and free', () => {
    const result = checkSettleRouting(routing, fullLibrary());
    expect(result.flatMap((r) => r.problems)).toEqual([]);
    for (const r of result) {
      expect(r.shown['app-paid']).toEqual(r.listed.map((l) => l.slug));
    }
  });

  it('reports a pick that is not published, and that members get fewer than two', () => {
    const missing = routing.notSure[0];
    const library = fullLibrary().filter(
      (c) => !(c.kind === missing.kind && c.slug === missing.slug),
    );
    const notSure = checkSettleRouting(routing, library)[0]!;
    expect(notSure.listed[0]).toMatchObject({ slug: missing.slug, found: false });
    expect(notSure.problems.map((p) => p.code)).toEqual(
      expect.arrayContaining(['missing', 'fewer-than-two']),
    );
  });

  it('reports a paid PowerDrop pick as locked for free members, on the app only', () => {
    expect(firstPowerDrop).toBeDefined();
    const library = fullLibrary().map((c) =>
      c.kind === 'powerDrop' && c.slug === firstPowerDrop!.slug ? { ...c, isFree: false } : c,
    );
    const route = checkSettleRouting(routing, library).find((r) =>
      r.listed.some((l) => l.slug === firstPowerDrop!.slug),
    )!;
    const codes = route.problems.map((p) => p.code);
    expect(codes).toContain('locked-for-free');
    expect(route.shown['app-free']).not.toContain(firstPowerDrop!.slug);
    expect(route.shown['app-paid']).toContain(firstPowerDrop!.slug);
    // The website never shows PowerDrops: it shows the stand-in card to everyone.
    expect(route.shown['web-free']).toEqual(route.shown['web-paid']);
  });

  it('reports a website stand-in card that is not published', () => {
    const library = fullLibrary().filter(
      (c) => !(c.kind === 'somaticCard' && c.slug === firstPowerDrop!.webFallback!.slug),
    );
    const problems = checkSettleRouting(routing, library).flatMap((r) => r.problems);
    expect(problems.map((p) => p.code)).toContain('web-fallback-missing');
  });
});
