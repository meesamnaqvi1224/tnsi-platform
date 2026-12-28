import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { simulateGuidance, type SimPractice } from './guidance-simulation';
import {
  isGentleReflection,
  isShortBodyPractice,
  pickHetPrimaryAndAlternative,
  pickTodaysPractices,
  type TodayCandidate,
} from './het-recommendation';

const c = (
  id: string,
  tags: string[],
  minutes: number | null,
  extra: Partial<TodayCandidate> = {},
): TodayCandidate => ({ id, tags, minutes, isWritten: false, isPowerDrop: false, ...extra });
const written = { isWritten: true };

const LIBRARY = [
  c('short-a', ['Safety'], 3),
  c('short-b', ['Safety'], 5),
  c('written-powerdrop', ['Safety'], 2.5, { isWritten: true, isPowerDrop: true }),
  c('long-safety', ['Safety'], 20),
  c('gentle', ['Safety'], 5, written),
  c('long-written', ['Safety'], 8, written),
  c('written-capacity', ['Capacity'], 3, written),
  c('unknown-length', ['Safety'], null),
];
const SHORT = ['short-a', 'short-b', 'written-powerdrop'];
const opts = (capacityScore: number, m: number, d = 0) => ({
  capacityScore,
  userKey: `m${m}`,
  dayKey: `d${d}`,
});
const picksFor = (library: TodayCandidate[], answer: number, settings = {}) =>
  Array.from({ length: 300 }, (_, m) =>
    pickTodaysPractices(library, opts(answer, m), settings).picks.map((p) => p.id),
  );

describe('what counts as short and body-based, and as gentle', () => {
  it('short means five minutes or less, not written, with a known length; PowerDrops always count', () => {
    expect(LIBRARY.filter(isShortBodyPractice).map((p) => p.id)).toEqual(SHORT);
    expect(isShortBodyPractice(c('x', ['Safety'], 5.2))).toBe(false);
  });
  it('gentle is a short written practice with Safety first', () => {
    expect(LIBRARY.filter(isGentleReflection).map((p) => p.id)).toEqual([
      'written-powerdrop',
      'gentle',
    ]);
    expect(isGentleReflection(c('x', ['Capacity', 'Safety'], 3, written))).toBe(false);
  });
});

describe("Today's Practice for the two lowest answers", () => {
  it.each([1, 2])('answer %s: is always short and body-based', (answer) => {
    const primaries = new Set(picksFor(LIBRARY, answer).map((p) => p[0]!));
    expect([...primaries].sort()).toEqual([...SHORT].sort());
  });

  it('"A lot is going on": the alternative is another short, body-based practice', () => {
    for (const [primary, alternative] of picksFor(LIBRARY, 1)) {
      expect(SHORT).toContain(alternative);
      expect(alternative).not.toBe(primary);
    }
  });

  it('"I\'m feeling unsettled": a gentle reflection or longer recording may be the alternative', () => {
    const alternatives = new Set(picksFor(LIBRARY, 2).map((p) => p[1]!));
    expect(alternatives).toContain('gentle');
    expect(alternatives).toContain('long-safety');
    expect(alternatives).not.toContain('long-written');
    expect(alternatives).not.toContain('written-capacity');
  });

  it.each([1, 2])('answer %s: still suggests something when nothing short exists', (answer) => {
    const thin = [c('long-safety', ['Safety'], 20), c('long-written', ['Safety'], 8, written)];
    for (const picks of picksFor(thin, answer)) expect(picks).toHaveLength(2);
    expect(pickTodaysPractices([], opts(answer, 1))).toEqual({ picks: [], condition: null });
  });

  it('a short practice with no condition tag is never picked and does not block the fallback', () => {
    const lib = [c('untagged', [], 3), c('long-safety', ['Safety'], 20)];
    expect(pickTodaysPractices(lib, opts(1, 1)).picks.map((p) => p.id)).toEqual(['long-safety']);
  });

  it.each([1, 2])(
    'answer %s, checking in again the same day: new short ones first, then a repeat, never a long one',
    (answer) => {
      for (const [primary] of picksFor(LIBRARY, answer, {
        shownEarlierTodayIds: new Set(['short-a', 'short-b']),
      }))
        expect(primary).toBe('written-powerdrop');
      for (const [primary] of picksFor(LIBRARY, answer, { shownEarlierTodayIds: new Set(SHORT) }))
        expect(SHORT).toContain(primary);
    },
  );
});

describe('answers 3 to 5 are unchanged', () => {
  it.each([3, 4, 5])('answer %s: exactly the usual two picks', (answer) => {
    for (let m = 0; m < 100; m++)
      expect(pickTodaysPractices(LIBRARY, opts(answer, m))).toEqual(
        pickHetPrimaryAndAlternative(LIBRARY, opts(answer, m)),
      );
  });

  it('checking in again the same day prefers what was not shown, and fills up from what was', () => {
    const all = LIBRARY.map((p) => p.id);
    const shownEarlierTodayIds = new Set(all.filter((id) => id !== 'gentle'));
    for (const picks of picksFor(LIBRARY, 3, { shownEarlierTodayIds })) {
      expect(picks[0]).toBe('gentle');
      expect(picks).toHaveLength(2);
    }
  });
});

/** Hard failures: a ranking or library change must not bring these back for a struggling member. */
describe('on the live library, for "A lot is going on" and "I\'m feeling unsettled"', () => {
  const live = JSON.parse(
    readFileSync(path.resolve(__dirname, '__fixtures__/live-catalogue.json'), 'utf8'),
  ) as SimPractice[];
  const low = simulateGuidance(live, { members: 20, days: 30 }).scenarios.filter(
    (s) => s.answer <= 2,
  );

  it("Today's Practice is never a reflection tool or a long recording, paid or free", () => {
    expect(low).toHaveLength(4);
    for (const s of low) {
      expect(s.noSuggestionShare).toBe(0);
      expect(s.primaryReflectionToolShare).toBe(0);
      expect(s.primaryLongAudioShare).toBe(0);
    }
  });

  it('"A lot is going on" has neither as the alternative; the two answers differ', () => {
    for (const s of low.filter((x) => x.answer === 1)) {
      expect(s.alternativeReflectionToolShare).toBe(0);
      expect(s.alternativeLongAudioShare).toBe(0);
    }
    const paid2 = low.find((s) => s.answer === 2 && s.tier === 'paid')!;
    expect(paid2.alternativeReflectionToolShare).toBeGreaterThan(0);
    expect(paid2.alternativeLongAudioShare).toBeGreaterThan(0);
  });

  it("cards and PowerDrops share Today's Practice, so nobody is left with the same few", () => {
    const removed = [
      'Interrupt the Spiral',
      'Feet First',
      'Load Bearing Ground',
      'Somatic Containment',
      'Energetic Separation',
      'Titrated Discharge',
      'Boundary Field Activation',
      'The Inner Compass',
      'The Growing Edge',
    ];
    const without = live.filter((p) => !removed.includes(p.title));
    for (const library of [live, without, without.filter((p) => p.format !== 'powerdrop')])
      for (const s of simulateGuidance(library, { members: 20, days: 30 }).scenarios.filter(
        (x) => x.answer <= 2,
      ))
        expect(s.distinctPrimaries).toBeGreaterThanOrEqual(s.tier === 'paid' ? 30 : 6);
  });

  it('the four food and fullness cards are not in the library the suggestions draw from', () => {
    const titles = live.map((p) => p.title);
    for (const t of [
      'The Hunger Signal Pause',
      'The Fullness Recognition Practice',
      'The Post-Meal Support Position',
      'The Nourishment Arrival Pause',
    ])
      expect(titles).not.toContain(t);
  });
});
