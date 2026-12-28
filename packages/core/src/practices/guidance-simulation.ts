/**
 * What the guidance engine actually serves: a deterministic simulation of Today's Practice and its
 * alternative over a practice library, for every check-in answer, both "Help me grow" choices, and
 * paid and free members. It calls the real ranking (`pickTodaysPractices`, and `pickLowStatePractices` for
 * the two lowest answers, as in the app: the website leaves PowerDrops out) with the same inputs the
 * website and API give it: the answer, the follow-up's order of conditions, the
 * per-member per-day rotation, and the practices finished in the last seven days.
 *
 * Simulated members check in once a day with the same answer and do Today's Practice each day, so the
 * "finished recently" rule is in play. Real members vary more, so real repeats are lower than shown.
 * The "Help me settle" path (Caroline's two fixed cards or PowerDrops per feeling) is not simulated:
 * it involves no ranking.
 *
 * The flags are things to REVIEW, not failures: what an overwhelmed member should be offered, how much
 * repetition is acceptable and how many practices are free are content decisions for Caroline (first
 * report, 16 Dec 2026). The limits below only decide what gets pointed out.
 */
import { hetPreferenceForFollowUp, type FollowUp } from '../check-in/follow-up';
import {
  HET_CONDITIONS,
  hetConditionsOf,
  isLowAnswer,
  pickLowStatePractices,
  pickTodaysPractices,
  type HetCondition,
} from './het-recommendation';

/** How a practice is done. Reflection tools and guided exercises are written; audio is listened to. */
export type GuidanceFormat =
  'reflection-tool' | 'guided-exercise' | 'audio' | 'interactive' | 'somatic-card' | 'powerdrop';

/** Somatic Cards and PowerDrops can be Today's Practice for the two lowest answers only. */
const LOW_ANSWERS_ONLY: readonly GuidanceFormat[] = ['somatic-card', 'powerdrop'];

export type SimPractice = {
  id: string;
  title: string;
  format: GuidanceFormat;
  minutes: number;
  tags: readonly string[];
  isFree: boolean;
  /** A guided practice listed under PowerDrops on the Practices page. */
  isPowerDrop?: boolean;
};

export type GuidancePath = 'none' | 'grow-expansion' | 'grow-participation';
export type GuidanceTier = 'paid' | 'free';
export type GuidanceScenario = {
  answer: 1 | 2 | 3 | 4 | 5;
  path: GuidancePath;
  tier: GuidanceTier;
};

/** Every answer; for answers 3 to 5 (where "Help me grow" is offered) also both grow choices. */
export const GUIDANCE_SCENARIOS: readonly GuidanceScenario[] = (['paid', 'free'] as const).flatMap(
  (tier) =>
    ([1, 2, 3, 4, 5] as const).flatMap((answer) =>
      (answer >= 3
        ? (['none', 'grow-expansion', 'grow-participation'] as const)
        : (['none'] as const)
      ).map((path) => ({ answer, path, tier })),
    ),
);

export const GUIDANCE_REVIEW_LIMITS = {
  /** An audio this long or longer counts as long. */
  longAudioMinutes: 10,
  /** Answers at or below this are "a lot is going on" / "unsettled". */
  overwhelmedUpTo: 2,
  /** More than this share of days repeating an earlier Today's Practice is pointed out. */
  maxRepeatShare: 0.5,
  /** Fewer different Today's Practices than this over the period is pointed out. */
  minDistinct: 5,
} as const;

export type ScenarioResult = GuidanceScenario & {
  poolSize: number;
  checkIns: number;
  /** Shares are 0..1 of all simulated check-ins. */
  noSuggestionShare: number;
  distinctPrimaries: number;
  primaryReflectionToolShare: number;
  primaryLongAudioShare: number;
  alternativeReflectionToolShare: number;
  alternativeLongAudioShare: number;
  repeatShare: number;
  primaryByCondition: Partial<Record<HetCondition, number>>;
  /** Most frequent Today's Practices, most frequent first. */
  topPrimaries: { title: string; format: GuidanceFormat; minutes: number; share: number }[];
};

export type GuidanceFlag = {
  code:
    | 'no-suggestion'
    | 'reflection-tool-when-overwhelmed'
    | 'long-audio-when-overwhelmed'
    | 'repeats'
    | 'few-choices';
  scenario: GuidanceScenario;
  message: string;
};

export type GuidanceReport = {
  members: number;
  days: number;
  catalogueSize: number;
  /** Practices per first condition and format, with how many are free. */
  supply: Record<
    string,
    { total: number; free: number; byFormat: Partial<Record<GuidanceFormat, number>> }
  >;
  scenarios: ScenarioResult[];
  flags: GuidanceFlag[];
  /** Practices no paid member is ever offered, as Today's Practice or the alternative. */
  neverOffered: { title: string; tags: readonly string[] }[];
};

const ANSWER_TEXT: Record<number, string> = {
  1: 'A lot is going on',
  2: "I'm feeling unsettled",
  3: "I'm okay",
  4: "I'm feeling good",
  5: 'I feel really well',
};
const PATH_TEXT: Record<GuidancePath, string> = {
  none: '',
  'grow-expansion': ' → grow: expand',
  'grow-participation': ' → grow: show up more fully',
};

/** "Paid · 3 I'm okay → grow: expand": how a scenario is named in reports. */
export function describeScenario(s: GuidanceScenario): string {
  return `${s.tier === 'paid' ? 'Paid' : 'Free'} · ${s.answer} ${ANSWER_TEXT[s.answer]}${PATH_TEXT[s.path]}`;
}

function followUpFor(path: GuidancePath): FollowUp | null {
  if (path === 'none') return null;
  return {
    v: 1,
    path: 'grow',
    growArea: path === 'grow-expansion' ? 'expansion' : 'participation',
  };
}

/** `YYYY-MM-DD`, `offset` days after `start` (UTC). */
function dayKey(start: string, offset: number): string {
  const d = new Date(`${start}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

const share = (n: number, of: number) => (of === 0 ? 0 : n / of);
const pct = (x: number) => `${Math.round(x * 100)}%`;

export function simulateGuidance(
  catalogue: readonly SimPractice[],
  options: { members?: number; days?: number; startDay?: string } = {},
): GuidanceReport {
  const members = options.members ?? 50;
  const days = options.days ?? 30;
  const startDay = options.startDay ?? '2027-01-01';
  const L = GUIDANCE_REVIEW_LIMITS;
  const byId = new Map(catalogue.map((p) => [p.id, p]));
  const offeredToPaid = new Set<string>();
  const scenarios: ScenarioResult[] = [];
  const flags: GuidanceFlag[] = [];

  for (const scenario of GUIDANCE_SCENARIOS) {
    const pool = catalogue
      .filter((p) => scenario.tier === 'paid' || p.isFree)
      .filter((p) => isLowAnswer(scenario.answer) || !LOW_ANSWERS_ONLY.includes(p.format))
      .map((p) => ({
        ...p,
        isWritten: p.format === 'reflection-tool' || p.format === 'guided-exercise',
        isPowerDrop: p.format === 'powerdrop' || (p.isPowerDrop ?? false),
        isSomaticCard: p.format === 'somatic-card',
      }));
    const followUp = followUpFor(scenario.path);
    const primaries = new Map<string, number>();
    const conditions = new Map<HetCondition, number>();
    let checkIns = 0;
    let none = 0;
    let reflection = 0;
    let longAudio = 0;
    let altReflection = 0;
    let altLongAudio = 0;
    let repeats = 0;

    for (let m = 0; m < members; m++) {
      const userKey = `simulated-member-${m}`;
      const done: string[] = [];
      for (let d = 0; d < days; d++) {
        checkIns++;
        const pick = {
          capacityScore: scenario.answer,
          preference: hetPreferenceForFollowUp(scenario.answer, followUp),
          userKey,
          dayKey: dayKey(startDay, d),
          recentlyCompletedIds: new Set(done.slice(-7)),
        };
        let primary: (typeof pool)[number] | null | undefined;
        let alternative: (typeof pool)[number] | null | undefined;
        let condition: HetCondition | null;
        if (isLowAnswer(scenario.answer)) {
          const low = pickLowStatePractices(pool, pick);
          primary = low.primary;
          alternative = low.longer ?? low.short[0];
          condition = low.condition;
          if (scenario.tier === 'paid') for (const p of low.short) offeredToPaid.add(p.id);
        } else {
          const usual = pickTodaysPractices(pool, pick, {
            alternativeFromCondition:
              scenario.path === 'grow-participation' ? 'Participation' : undefined,
          });
          [primary, alternative] = usual.picks;
          condition = usual.condition;
        }
        if (!primary) {
          none++;
          continue;
        }
        if (done.includes(primary.id)) repeats++;
        done.push(primary.id);
        primaries.set(primary.id, (primaries.get(primary.id) ?? 0) + 1);
        if (condition) conditions.set(condition, (conditions.get(condition) ?? 0) + 1);
        if (primary.format === 'reflection-tool') reflection++;
        if (primary.format === 'audio' && primary.minutes >= L.longAudioMinutes) longAudio++;
        if (alternative?.format === 'reflection-tool') altReflection++;
        if (alternative?.format === 'audio' && alternative.minutes >= L.longAudioMinutes)
          altLongAudio++;
        if (scenario.tier === 'paid') {
          offeredToPaid.add(primary.id);
          if (alternative) offeredToPaid.add(alternative.id);
        }
      }
    }

    const result: ScenarioResult = {
      ...scenario,
      poolSize: pool.length,
      checkIns,
      noSuggestionShare: share(none, checkIns),
      distinctPrimaries: primaries.size,
      primaryReflectionToolShare: share(reflection, checkIns),
      primaryLongAudioShare: share(longAudio, checkIns),
      alternativeReflectionToolShare: share(altReflection, checkIns),
      alternativeLongAudioShare: share(altLongAudio, checkIns),
      repeatShare: share(repeats, checkIns),
      primaryByCondition: Object.fromEntries(
        [...conditions].map(([c, n]) => [c, share(n, checkIns)]),
      ),
      topPrimaries: [...primaries]
        .sort((a, b) => b[1] - a[1] || byId.get(a[0])!.title.localeCompare(byId.get(b[0])!.title))
        .slice(0, 5)
        .map(([id, n]) => {
          const p = byId.get(id)!;
          return {
            title: p.title,
            format: p.format,
            minutes: p.minutes,
            share: share(n, checkIns),
          };
        }),
    };
    scenarios.push(result);

    const flag = (code: GuidanceFlag['code'], message: string) =>
      flags.push({ code, scenario, message });
    if (result.noSuggestionShare > 0)
      flag(
        'no-suggestion',
        `No Today's Practice on ${pct(result.noSuggestionShare)} of check-ins.`,
      );
    if (scenario.answer <= L.overwhelmedUpTo && result.primaryReflectionToolShare > 0)
      flag(
        'reflection-tool-when-overwhelmed',
        `Today's Practice is a written reflection tool on ${pct(result.primaryReflectionToolShare)} of check-ins.`,
      );
    if (scenario.answer <= L.overwhelmedUpTo && result.primaryLongAudioShare > 0)
      flag(
        'long-audio-when-overwhelmed',
        `Today's Practice is an audio of ${L.longAudioMinutes} minutes or more on ${pct(result.primaryLongAudioShare)} of check-ins.`,
      );
    if (result.repeatShare > L.maxRepeatShare)
      flag(
        'repeats',
        `Today's Practice repeats an earlier one on ${pct(result.repeatShare)} of days.`,
      );
    if (result.checkIns > none && result.distinctPrimaries < L.minDistinct)
      flag(
        'few-choices',
        `Only ${result.distinctPrimaries} different Today's Practice${result.distinctPrimaries === 1 ? '' : 's'} in ${days} days.`,
      );
  }

  const supply: GuidanceReport['supply'] = {};
  for (const p of catalogue) {
    const key = hetConditionsOf(p.tags)[0] ?? 'Untagged';
    const row = (supply[key] ??= { total: 0, free: 0, byFormat: {} });
    row.total++;
    if (p.isFree) row.free++;
    row.byFormat[p.format] = (row.byFormat[p.format] ?? 0) + 1;
  }
  for (const c of HET_CONDITIONS) supply[c] ??= { total: 0, free: 0, byFormat: {} };

  return {
    members,
    days,
    catalogueSize: catalogue.length,
    supply,
    scenarios,
    flags,
    neverOffered: catalogue
      .filter((p) => !offeredToPaid.has(p.id) && !LOW_ANSWERS_ONLY.includes(p.format))
      .map((p) => ({ title: p.title, tags: p.tags })),
  };
}
