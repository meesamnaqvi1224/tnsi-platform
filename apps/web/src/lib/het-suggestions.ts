import { sanityFetch } from '@tnsi/cms/server';
import {
  CHECKIN_FOLLOW_UP_ITEMS_QUERY,
  HET_POWER_DROPS_QUERY,
  HET_SOMATIC_CARDS_QUERY,
} from '@tnsi/cms';
import {
  FOLLOW_UP_ROUTING,
  hetPreferenceForFollowUp,
  isLowAnswer,
  isSettleFollowUp,
  pickHetRecommendations,
  pickHetSuggestions,
  pickLowStatePractices,
  pickSettleItems,
  type FollowUpCandidate,
  type HetCondition,
  type HetContentKind,
  type HetPickOptions,
  type TodayCandidate,
} from '@tnsi/core';
import { everyCheckInDrives, getLatestCheckIn, getShownEarlierToday } from './check-ins';
import { drivingDayKey, preferFresh } from './check-in-driving';
import { followUpOfCheckIn } from './check-in-follow-up';
import { patternConfidenceOf } from './pattern-confidence';
import { getRecentlyDoneIds, getTodayCandidates, type PracticeSummary } from './practices';

type RawItem = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  tags: string[] | null;
  isFree?: boolean;
};

export type HetSuggestionItem = {
  kind: HetContentKind;
  id: string;
  /** PowerDrops and Somatic Cards are opened by slug; a guided practice by its id. */
  slug: string | null;
  title: string;
  description: string | null;
};

export type HetSuggestions = {
  /** The Developmental Condition the first suggestion answers to, or `null` when there is nothing to suggest. */
  condition: HetCondition | null;
  items: HetSuggestionItem[];
  /**
   * Only for "A lot is going on" and "I'm feeling unsettled": Today's Practice, which may be a guided
   * practice, a Somatic Card or (in the app) a PowerDrop. `practice` is set when it is a guided practice.
   */
  today?: { item: HetSuggestionItem; practice: PracticeSummary | null };
};

type LowCandidate = TodayCandidate & {
  out: HetSuggestionItem;
  isFree: boolean;
  practice: PracticeSummary | null;
};

type Candidate = { id: string; tags: string[]; out: HetSuggestionItem; isFree: boolean };

type FollowUpRaw = RawItem & {
  kind: 'somaticCard' | 'powerDrop';
  patterns: string[] | null;
};
type SettleCandidate = FollowUpCandidate & { out: HetSuggestionItem };

const NONE: HetSuggestions = { condition: null, items: [] };

const practiceItem = (p: PracticeSummary): HetSuggestionItem => ({
  kind: 'practice',
  id: p.id,
  slug: null,
  title: p.title,
  description: p.description,
});

/**
 * One short, mixed set of suggestions from the whole content library for the member's latest check-in.
 *
 * - "I'm okay" and above: the guided practice already picked by `getRecommendedPractices`, plus the
 *   best-matching PowerDrop and Somatic Card (see `@tnsi/core`'s `pickHetSuggestions`).
 * - "A lot is going on" and "I'm feeling unsettled": Today's Practice and the choices beside it come from
 *   one pool of short practices, Somatic Cards and PowerDrops (see `pickLowStatePractices`); "unsettled"
 *   also gets a gentle reflection or a longer recording.
 *
 * PowerDrops and Somatic Cards are matched on the `hetConditions` set in Sanity; an item without them is
 * never suggested. A free-tier member (`freeOnly`) is only offered what is free (an untagged item counts
 * as paid): a suggestion never opens paid content (Caroline, 28 Dec 2026, replacing the 12 Dec rule).
 * Never throws: if the CMS is unreachable this is simply empty, and the guided-practice recommendation
 * is unaffected.
 */
export async function getHetSuggestions(
  userId: string,
  options: {
    freeOnly?: boolean;
    practice: PracticeSummary | null;
    /** The website cannot open PowerDrops, so it asks for a card in their place. Defaults to the app. */
    surface?: 'web' | 'app';
  },
): Promise<HetSuggestions> {
  try {
    const latest = await getLatestCheckIn(userId);
    if (!latest) return NONE;

    const [drops, cards] = await Promise.all([
      sanityFetch<RawItem[]>(HET_POWER_DROPS_QUERY),
      sanityFetch<RawItem[]>(HET_SOMATIC_CARDS_QUERY),
    ]);

    const toItem = (kind: HetContentKind, raw: RawItem): Candidate => ({
      id: raw.id,
      tags: raw.tags ?? [],
      out: {
        kind,
        id: raw.id,
        slug: raw.slug,
        title: raw.title,
        description: raw.description ?? null,
      } satisfies HetSuggestionItem,
      isFree: raw.isFree ?? false,
    });

    const pools: Record<HetContentKind, Candidate[]> = {
      practice: options.practice
        ? [
            {
              id: options.practice.id,
              tags: options.practice.tags,
              out: practiceItem(options.practice),
              isFree: options.practice.isFree,
            },
          ]
        : [],
      powerDrop: (drops ?? [])
        .map((d) => toItem('powerDrop', d))
        .filter((d) => !options.freeOnly || d.isFree),
      somaticCard: (cards ?? [])
        .map((c) => toItem('somaticCard', c))
        .filter((c) => !options.freeOnly || c.isFree),
    };

    // The check-in follow-up (when the feature is on and the member answered it). A grow choice reorders
    // the conditions for every kind; a settle choice replaces the list below with Caroline's two.
    const followUp = followUpOfCheckIn(latest);
    const pick: HetPickOptions = {
      capacityScore: latest.capacityScore,
      userKey: userId,
      dayKey: drivingDayKey(latest, everyCheckInDrives()),
      preference: hetPreferenceForFollowUp(latest.capacityScore, followUp),
    };
    /** Caroline's two for the feeling the member named (or "Not sure"); empty when they named none. */
    const settleFor = async (): Promise<HetSuggestionItem[]> => {
      if (!isSettleFollowUp(followUp) || !FOLLOW_UP_ROUTING) return [];
      const rows = (await sanityFetch<FollowUpRaw[]>(CHECKIN_FOLLOW_UP_ITEMS_QUERY)) ?? [];
      const candidates: SettleCandidate[] = rows.map((r) => ({
        kind: r.kind,
        slug: r.slug,
        patterns: r.patterns ?? [],
        patternConfidence: patternConfidenceOf(r.kind, r.slug),
        isFree: r.isFree ?? false,
        out: {
          kind: r.kind,
          id: r.id,
          slug: r.slug,
          title: r.title,
          description: r.description ?? null,
        },
      }));
      // Cards and PowerDrops for the answer alone, used only to fill a gap behind the named practices.
      // Enough of them that a free member still gets two when both named ones are paid.
      const brief = [...pools.somaticCard, ...(options.surface === 'web' ? [] : pools.powerDrop)];
      const fresh = brief.filter((c) => !shown.has(c.id));
      const fallback: SettleCandidate[] = [fresh, brief]
        .flatMap((pool) => pickHetRecommendations(pool, pick, 4).picks)
        .map(({ out, isFree }) => ({
          kind: out.kind as 'somaticCard' | 'powerDrop',
          slug: out.slug ?? out.id,
          patterns: [],
          isFree,
          out,
        }));
      return pickSettleItems({
        routing: FOLLOW_UP_ROUTING,
        followUp,
        candidates,
        fallback,
        freeOnly: options.freeOnly,
        surface: options.surface,
        userKey: pick.userKey,
        dayKey: pick.dayKey,
      }).map((c) => c.out);
    };
    const shown = await getShownEarlierToday(latest);

    if (isLowAnswer(latest.capacityScore)) {
      const onWeb = options.surface === 'web';
      const [guided, recentlyCompletedIds] = await Promise.all([
        getTodayCandidates({ freeOnly: options.freeOnly }),
        getRecentlyDoneIds(userId, latest.completedAt),
      ]);
      const short = { isWritten: false, minutes: null };
      const pool: LowCandidate[] = [
        ...guided.map((g) => ({
          ...g,
          out: practiceItem(g.row),
          isFree: g.row.isFree,
          practice: g.row,
        })),
        ...pools.somaticCard.map((c) => ({
          ...c,
          ...short,
          isPowerDrop: false,
          isSomaticCard: true,
          practice: null,
        })),
        ...(onWeb ? [] : pools.powerDrop).map((d) => ({
          ...d,
          ...short,
          isPowerDrop: true,
          practice: null,
        })),
      ];
      const lowPick = { ...pick, recentlyCompletedIds };
      const pickLow = (excludeIds?: ReadonlySet<string>) =>
        pickLowStatePractices(pool, lowPick, { excludeIds, shownEarlierTodayIds: shown });

      const plain = pickLow();
      const settle = await settleFor();
      // Today's Practice is never one of the two already shown for the feeling.
      const low = settle.length > 0 ? pickLow(new Set(settle.map((i) => i.id))) : plain;
      if (!low.primary) return { condition: null, items: settle };

      const longer = low.longer ? [low.longer.out] : [];
      const beside =
        settle.length > 0
          ? [...settle, ...longer]
          : [...low.short.slice(0, 2 - longer.length).map((c) => c.out), ...longer];
      // The app has one list and leads with its first item; the website shows Today's Practice on its own.
      const leads = !onWeb && settle.length === 0;
      return {
        condition:
          settle.length > 0 ? null : leads ? low.condition : (low.shortCondition ?? low.condition),
        items: leads ? [low.primary.out, ...beside] : beside,
        today: { item: low.primary.out, practice: low.primary.practice },
      };
    }

    // The website cannot open PowerDrops, so there the PowerDrop's place goes to a second Somatic Card
    // (same ranking, never the same card twice). The app keeps the usual one of each kind.
    const slots = options.surface === 'web' ? { powerDrop: 0, somaticCard: 2 } : {};
    const whole = pickHetSuggestions(pools, pick, 3, slots);
    let { items, condition: firstItemCondition, conditionByKind } = whole;
    // A later check-in the same day (when every check-in drives) prefers what has not been shown yet today;
    // where nothing new is left for a slot, the earlier item is allowed to repeat.
    if (shown.size > 0) {
      const freshPools = {
        practice: pools.practice,
        powerDrop: pools.powerDrop.filter((c) => !shown.has(c.id)),
        somaticCard: pools.somaticCard.filter((c) => !shown.has(c.id)),
      };
      const fresh = pickHetSuggestions(freshPools, pick, 3, slots);
      if (fresh.items.length > 0) {
        items = preferFresh(whole.items, fresh.items);
        firstItemCondition = fresh.condition ?? firstItemCondition;
        conditionByKind = { ...conditionByKind, ...fresh.conditionByKind };
      }
    }

    const settle = await settleFor();
    // No named practice is shown as "answering to" a condition: a feeling is not one.
    if (settle.length > 0) return { condition: null, items: settle };
    // The reason line describes the condition this list answers to. By default that is the first
    // suggestion's (the app's hero). On the website the guided practice is shown elsewhere as Today's
    // Practice and is not in this list, so the line takes its condition from the first CARD shown, which
    // is what sits under it. Exception, on both surfaces: a member who chose "Show up more fully in my
    // life" always gets the neutral line, because no Somatic Card or PowerDrop is tagged Participation
    // and naming another condition over cards they asked to be about participation would mislead.
    const choseParticipation = followUp?.path === 'grow' && followUp.growArea === 'participation';
    const condition = choseParticipation
      ? null
      : options.surface === 'web'
        ? (conditionByKind.somaticCard ?? firstItemCondition)
        : firstItemCondition;
    return { condition, items: items.map((s) => s.item.out) };
  } catch (error) {
    console.error('[het-suggestions] failed:', error);
    return NONE;
  }
}
