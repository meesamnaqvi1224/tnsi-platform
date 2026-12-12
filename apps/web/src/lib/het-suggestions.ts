import { sanityFetch } from '@tnsi/cms/server';
import {
  CHECKIN_FOLLOW_UP_ITEMS_QUERY,
  HET_POWER_DROPS_QUERY,
  HET_SOMATIC_CARDS_QUERY,
} from '@tnsi/cms';
import {
  FOLLOW_UP_ROUTING,
  hetPreferenceForFollowUp,
  isSettleFollowUp,
  pickHetSuggestions,
  pickSettleItems,
  type FollowUpCandidate,
  type HetCondition,
  type HetContentKind,
  type HetPickOptions,
} from '@tnsi/core';
import { everyCheckInDrives, getLatestCheckIn, getShownEarlierToday } from './check-ins';
import { drivingDayKey, preferFresh } from './check-in-driving';
import { followUpOfCheckIn } from './check-in-follow-up';
import { patternConfidenceOf } from './pattern-confidence';
import type { PracticeSummary } from './practices';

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
};

type Candidate = { id: string; tags: string[]; out: HetSuggestionItem; isFree: boolean };

type FollowUpRaw = RawItem & {
  kind: 'somaticCard' | 'powerDrop';
  patterns: string[] | null;
};
type SettleCandidate = FollowUpCandidate & { out: HetSuggestionItem };

const NONE: HetSuggestions = { condition: null, items: [] };

/**
 * One short, mixed set of suggestions from the whole content library for the
 * member's latest primary check-in: the guided practice already picked by
 * `getRecommendedPractices`, plus the best-matching PowerDrop and Somatic
 * Card (see `@tnsi/core`'s `pickHetSuggestions`). PowerDrops and Somatic
 * Cards are matched on the `hetConditions` set in Sanity; an item without
 * them is never suggested. A free-tier member (`freeOnly`) is only offered
 * free PowerDrops (an untagged item counts as paid). Somatic Cards are suggested to
 * everyone alike: a free member may open any Card the engine suggests to them, paid or
 * not (owner decision, 12 Dec 2026; enforced by `somaticCardAccessFor`). Never throws: if the CMS is unreachable this is simply
 * empty, and the guided-practice recommendation is unaffected.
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
              out: {
                kind: 'practice',
                id: options.practice.id,
                slug: null,
                title: options.practice.title,
                description: options.practice.description,
              } satisfies HetSuggestionItem,
              isFree: options.practice.isFree,
            },
          ]
        : [],
      powerDrop: (drops ?? [])
        .map((d) => toItem('powerDrop', d))
        .filter((d) => !options.freeOnly || d.isFree),
      // Not filtered for free members: a suggested Card opens for them (see the comment above).
      somaticCard: (cards ?? []).map((c) => ({ ...toItem('somaticCard', c), isFree: true })),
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
    // The website cannot open PowerDrops, so there the PowerDrop's place goes to a second Somatic Card
    // (same ranking, never the same card twice). The app keeps the usual one of each kind.
    const slots = options.surface === 'web' ? { powerDrop: 0, somaticCard: 2 } : {};
    const whole = pickHetSuggestions(pools, pick, 3, slots);
    let { items, condition: firstItemCondition, conditionByKind } = whole;
    // A later check-in the same day (when every check-in drives) prefers what has not been shown yet today;
    // where nothing new is left for a slot, the earlier item is allowed to repeat.
    const shown = await getShownEarlierToday(latest);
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

    if (isSettleFollowUp(followUp) && FOLLOW_UP_ROUTING) {
      const rows = (await sanityFetch<FollowUpRaw[]>(CHECKIN_FOLLOW_UP_ITEMS_QUERY)) ?? [];
      const candidates: SettleCandidate[] = rows.map((r) => ({
        kind: r.kind,
        slug: r.slug,
        patterns: r.patterns ?? [],
        patternConfidence: patternConfidenceOf(r.kind, r.slug),
        // A suggested Card opens for every member, so it never counts as locked here.
        isFree: r.kind === 'somaticCard' || (r.isFree ?? false),
        out: {
          kind: r.kind,
          id: r.id,
          slug: r.slug,
          title: r.title,
          description: r.description ?? null,
        },
      }));
      // The answer-only brief items, used only to fill a gap behind the named practices.
      const fallback: SettleCandidate[] = items
        .filter((s) => s.kind !== 'practice')
        .map((s) => ({
          kind: s.kind as 'somaticCard' | 'powerDrop',
          slug: s.item.out.slug ?? s.item.id,
          patterns: [],
          isFree: s.kind === 'somaticCard' || s.item.isFree,
          out: s.item.out,
        }));
      const settle = pickSettleItems({
        routing: FOLLOW_UP_ROUTING,
        followUp,
        candidates,
        fallback,
        freeOnly: options.freeOnly,
        surface: options.surface,
        userKey: pick.userKey,
        dayKey: pick.dayKey,
      });
      // No named practice is shown as "answering to" a condition: a feeling is not one.
      if (settle.length > 0) return { condition: null, items: settle.map((c) => c.out) };
    }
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
