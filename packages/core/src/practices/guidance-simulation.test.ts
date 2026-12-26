import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { HET_CONDITIONS } from './het-recommendation';
import {
  GUIDANCE_SCENARIOS,
  describeScenario,
  simulateGuidance,
  type GuidanceScenario,
  type SimPractice,
} from './guidance-simulation';

const p = (
  id: string,
  format: SimPractice['format'],
  minutes: number,
  tags: string[],
  isFree = false,
): SimPractice => ({ id, title: id, format, minutes, tags, isFree });

/** A small library with one weakness of each kind the report should point out. */
const LIBRARY: SimPractice[] = [
  p('safety-reflection', 'reflection-tool', 4, ['Safety']),
  p('safety-long-audio', 'audio', 20, ['Safety']),
  p('safety-short-audio', 'audio', 3, ['Safety'], true),
  p('capacity-audio', 'audio', 4, ['Capacity'], true),
  p('availability-reflection', 'reflection-tool', 5, ['Availability']),
  p('expansion-audio', 'audio', 5, ['Expansion']),
  p('participation-reflection', 'reflection-tool', 4, ['Participation']),
  p('untagged', 'audio', 5, ['Breath']),
];

const OPTIONS = { members: 10, days: 14 };
const scenario = (tier: 'paid' | 'free', answer: 1 | 2 | 3 | 4 | 5, path = 'none') =>
  ({ tier, answer, path }) as GuidanceScenario;
const flagsFor = (r: ReturnType<typeof simulateGuidance>, s: GuidanceScenario) =>
  r.flags.filter((f) => describeScenario(f.scenario) === describeScenario(s)).map((f) => f.code);

describe('simulateGuidance', () => {
  it('covers every answer, both grow choices from answer 3, and paid and free', () => {
    expect(GUIDANCE_SCENARIOS).toHaveLength(22);
    expect(GUIDANCE_SCENARIOS.filter((s) => s.answer <= 2 && s.path !== 'none')).toHaveLength(0);
  });

  it('is deterministic', () => {
    expect(simulateGuidance(LIBRARY, OPTIONS)).toEqual(simulateGuidance(LIBRARY, OPTIONS));
  });

  it('always has a suggestion when every condition has a practice', () => {
    const r = simulateGuidance(LIBRARY, OPTIONS);
    expect(r.flags.filter((f) => f.code === 'no-suggestion')).toEqual([]);
    expect(r.scenarios.every((s) => s.checkIns === 140)).toBe(true);
  });

  it('points out written tools and long audio when an overwhelmed member can get nothing shorter', () => {
    const nothingShort = LIBRARY.filter((x) => x.format === 'reflection-tool' || x.minutes >= 10);
    const r = simulateGuidance(nothingShort, OPTIONS);
    expect(flagsFor(r, scenario('paid', 1))).toEqual(
      expect.arrayContaining(['reflection-tool-when-overwhelmed', 'long-audio-when-overwhelmed']),
    );
    // With short practices in the library, neither is offered as Today's Practice.
    const full = flagsFor(simulateGuidance(LIBRARY, OPTIONS), scenario('paid', 1));
    expect(full).not.toContain('reflection-tool-when-overwhelmed');
    expect(full).not.toContain('long-audio-when-overwhelmed');
    // Only the two lowest answers are pointed out.
    expect(flagsFor(r, scenario('paid', 3))).not.toContain('reflection-tool-when-overwhelmed');
  });

  it('points out a free member who gets the same practice every day', () => {
    const r = simulateGuidance(LIBRARY, OPTIONS);
    const free3 = r.scenarios.find(
      (s) => s.tier === 'free' && s.answer === 3 && s.path === 'none',
    )!;
    expect(free3.poolSize).toBe(2);
    expect(free3.topPrimaries[0]).toMatchObject({ title: 'capacity-audio', share: 1 });
    expect(flagsFor(r, scenario('free', 3))).toEqual(
      expect.arrayContaining(['repeats', 'few-choices']),
    );
  });

  it('lists practices no paid member is ever offered, such as one with no condition tag', () => {
    const r = simulateGuidance(LIBRARY, OPTIONS);
    expect(r.neverOffered.map((n) => n.title)).toContain('untagged');
    expect(r.supply.Untagged).toMatchObject({ total: 1 });
    expect(r.supply.Expansion).toMatchObject({ total: 1, free: 0 });
  });

  it('points out check-ins with no suggestion at all', () => {
    const r = simulateGuidance([], OPTIONS);
    expect(r.flags.filter((f) => f.code === 'no-suggestion')).toHaveLength(22);
    expect(r.flags.filter((f) => f.code === 'few-choices')).toHaveLength(0);
  });
});

describe('Developmental Conditions offered in the CMS', () => {
  it('are exactly the ones the recommendation ranks by, in the same order', () => {
    const source = readFileSync(
      path.resolve(__dirname, '../../../cms/src/lib/practice-rules.ts'),
      'utf8',
    );
    const block = source.slice(
      source.indexOf('PRACTICE_CONDITIONS = ['),
      source.indexOf('] as const'),
    );
    expect([...block.matchAll(/'([A-Za-z]+)'/g)].map((m) => m[1])).toEqual([...HET_CONDITIONS]);
  });
});

/**
 * Hard failures, not review flags: a change to the ranking that leaves any check-in without a Today's
 * Practice must not pass. The other flags stay for review (content decisions for Caroline).
 */
describe('every check-in gets a suggestion', () => {
  const noSuggestion = (r: ReturnType<typeof simulateGuidance>) =>
    r.scenarios.filter((s) => s.noSuggestionShare > 0).map(describeScenario);

  it('on the live library (snapshot from Sanity, refreshed with guidance:report --snapshot)', () => {
    const live = JSON.parse(
      readFileSync(path.resolve(__dirname, '__fixtures__/live-catalogue.json'), 'utf8'),
    ) as SimPractice[];
    expect(live.length).toBeGreaterThan(0);
    const r = simulateGuidance(live, { members: 20, days: 30 });
    expect(noSuggestion(r)).toEqual([]);
    expect(r.scenarios).toHaveLength(GUIDANCE_SCENARIOS.length);
  });

  it.each(HET_CONDITIONS)('when the only practice is tagged %s', (condition) => {
    const r = simulateGuidance([p(`only-${condition}`, 'audio', 5, [condition], true)], OPTIONS);
    expect(noSuggestion(r)).toEqual([]);
  });

  it('for paid members when every practice is paid', () => {
    const paidOnly = HET_CONDITIONS.map((c) => p(`paid-${c}`, 'audio', 5, [c]));
    const r = simulateGuidance(paidOnly, OPTIONS);
    expect(noSuggestion(r).filter((name) => name.startsWith('Paid'))).toEqual([]);
  });
});
