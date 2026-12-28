import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sanityFetch = vi.fn();
const getLatestCheckIn = vi.fn();
vi.mock('@tnsi/cms/server', () => ({ sanityFetch: (q: string) => sanityFetch(q) }));
const shownEarlier = vi.fn();
vi.mock('./check-ins', () => ({
  getLatestCheckIn: (u: string) => getLatestCheckIn(u),
  everyCheckInDrives: () => true,
  getShownEarlierToday: () => shownEarlier(),
}));

const getTodayCandidates = vi.fn();
const getRecentlyDoneIds = vi.fn();
vi.mock('./practices', () => ({
  getTodayCandidates: (o: unknown) => getTodayCandidates(o),
  getRecentlyDoneIds: (...a: unknown[]) => getRecentlyDoneIds(...a),
}));

import { HET_WHY_FALLBACK, hetWhyLine } from '@tnsi/core';
import { getHetSuggestions } from './het-suggestions';
import type { PracticeSummary } from './practices';

const practice = {
  id: 'p1',
  title: 'The Mountain State',
  description: 'steady',
  tags: ['Capacity', 'Safety'],
  isFree: false,
} as unknown as PracticeSummary;

const drops = [
  {
    id: 'd-free',
    title: 'Exhale',
    slug: 'exhale',
    description: 'x',
    tags: ['Safety', 'Capacity'],
    isFree: true,
  },
  {
    id: 'd-paid',
    title: 'Softness',
    slug: 'softness',
    description: 'y',
    tags: ['Safety'],
    isFree: false,
  },
];
const cards = [
  { id: 'c1', title: 'Heel Press', slug: 'heel-press', description: 'z', tags: ['Safety'] },
];

/** What `getTodayCandidates` returns for one guided practice. */
const guided = (
  id: string,
  tags: string[],
  minutes: number,
  isWritten = false,
  isFree = false,
) => ({
  id,
  tags,
  minutes,
  isWritten,
  isPowerDrop: false,
  row: { id, title: id, description: null, tags, isFree },
});
const GUIDED = [
  guided('short-practice', ['Safety'], 2, false, true),
  guided('recording', ['Safety'], 12, false, true),
  guided('gentle-tool', ['Safety'], 4, true),
  guided('long-tool', ['Safety'], 9, true),
  guided('capacity-tool', ['Capacity'], 4, true),
];
const at = { completedAt: new Date('2026-11-18T09:00:00Z') };

beforeEach(() => {
  sanityFetch.mockReset();
  getLatestCheckIn.mockReset();
  shownEarlier.mockReset();
  shownEarlier.mockResolvedValue(new Set<string>());
  getTodayCandidates.mockReset();
  getTodayCandidates.mockImplementation(async (o: { freeOnly?: boolean }) =>
    o.freeOnly ? GUIDED.filter((g) => g.row.isFree) : GUIDED,
  );
  getRecentlyDoneIds.mockReset();
  getRecentlyDoneIds.mockResolvedValue(new Set<string>());
  sanityFetch.mockImplementation(async (q: string) => (q.includes('powerDrop') ? drops : cards));
  getLatestCheckIn.mockResolvedValue({ capacityScore: 1, completedDate: new Date('2026-11-18') });
});

describe('getHetSuggestions', () => {
  it('leads with the guided practice for a higher answer', async () => {
    getLatestCheckIn.mockResolvedValue({ capacityScore: 3, completedDate: new Date('2026-11-18') });
    const r = await getHetSuggestions('u1', { practice });
    expect(r.items[0]!.kind).toBe('practice');
  });

  it('a free member is offered free PowerDrops and free cards only', async () => {
    getLatestCheckIn.mockResolvedValue({ capacityScore: 3, completedDate: new Date('2026-11-18') });
    const withPaidCard = await getHetSuggestions('u1', { practice, freeOnly: true });
    expect(withPaidCard.items.find((i) => i.kind === 'powerDrop')?.id).toBe('d-free');
    expect(withPaidCard.items.some((i) => i.kind === 'somaticCard')).toBe(false);
    sanityFetch.mockImplementation(async (q: string) =>
      q.includes('powerDrop') ? drops : [...cards, { ...cards[0], id: 'c-free', isFree: true }],
    );
    const withFreeCard = await getHetSuggestions('u1', { practice, freeOnly: true });
    expect(withFreeCard.items.find((i) => i.kind === 'somaticCard')?.id).toBe('c-free');
  });

  it('suggests nothing without a check-in, and never throws when the CMS fails', async () => {
    getLatestCheckIn.mockResolvedValue(null);
    expect(await getHetSuggestions('u1', { practice })).toEqual({ condition: null, items: [] });
    getLatestCheckIn.mockResolvedValue({ capacityScore: 1, completedDate: new Date('2026-11-18') });
    sanityFetch.mockRejectedValue(new Error('down'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await getHetSuggestions('u1', { practice })).toEqual({ condition: null, items: [] });
  });

  it('still returns the practice when the CMS is unconfigured (null results)', async () => {
    getLatestCheckIn.mockResolvedValue({ capacityScore: 3, completedDate: new Date('2026-11-18') });
    sanityFetch.mockResolvedValue(null);
    const r = await getHetSuggestions('u1', { practice });
    expect(r.items.map((i) => i.kind)).toEqual(['practice']);
  });
});

describe('getHetSuggestions with the check-in follow-up', () => {
  afterEach(() => vi.unstubAllEnvs());

  // A small library holding the practices Caroline named for "I can't switch off".
  const items = [
    {
      kind: 'somaticCard',
      id: 'c-sigh',
      title: 'The Physiological Sigh',
      slug: 'the-physiological-sigh',
      description: 's',
      patterns: ['functional-overdrive'],
      isFree: true,
    },
    {
      kind: 'somaticCard',
      id: 'c-horizon',
      title: 'The Horizon Lock',
      slug: 'the-horizon-lock',
      description: 'h',
      patterns: ['functional-overdrive', 'hypervigilance'],
      isFree: true,
    },
    {
      kind: 'powerDrop',
      id: 'd-locked',
      title: 'Locked Drop',
      slug: 'locked-drop',
      description: 'l',
      patterns: ['hypervigilance'],
      isFree: false,
    },
  ];
  const settle = { v: 1, path: 'pattern', pattern: 'functional-overdrive' };

  const arrange = (followUp: unknown, capacityScore = 2, extra: Record<string, unknown> = {}) => {
    getLatestCheckIn.mockResolvedValue({
      capacityScore,
      completedDate: new Date('2026-11-24'),
      metadata: followUp ? { followUp } : {},
    });
    sanityFetch.mockImplementation(async (q: string) => {
      if (q.includes('"kind": _type')) return items;
      return q.includes('powerDrop') ? drops : cards;
    });
    return extra;
  };

  it('does nothing different while the feature is off, even if an answer is stored', async () => {
    arrange(settle);
    const r = await getHetSuggestions('u1', { practice });
    expect(r.items.map((i) => i.slug)).not.toContain('the-physiological-sigh');
  });

  it('"unsettled" shows the two named practices in order, then one gentle or longer option', async () => {
    vi.stubEnv('CHECKIN_FOLLOW_UP_ENABLED', 'true');
    arrange(settle);
    for (const surface of ['app', 'web'] as const) {
      const r = await getHetSuggestions('u1', { practice, surface });
      expect(r.items.slice(0, 2).map((i) => i.slug)).toEqual([
        'the-physiological-sigh',
        'the-horizon-lock',
      ]);
      expect(r.items).toHaveLength(3);
      expect(['recording', 'gentle-tool']).toContain(r.items[2]!.id);
      expect(r.condition).toBeNull();
    }
  });

  it("Today's Practice is never one of the two shown for the feeling", async () => {
    vi.stubEnv('CHECKIN_FOLLOW_UP_ENABLED', 'true');
    arrange(settle, 1);
    getTodayCandidates.mockResolvedValue([]);
    const pair = items.slice(0, 2).map(({ id, title, slug, description }) => ({
      id,
      title,
      slug,
      description,
      tags: ['Safety'],
      isFree: true,
    }));
    sanityFetch.mockImplementation(async (q: string) => {
      if (q.includes('"kind": _type')) return items;
      return q.includes('powerDrop') ? [] : [...pair, ...cards];
    });
    for (const u of ['u1', 'u2', 'u3', 'u4', 'u5']) {
      const r = await getHetSuggestions(u, { practice, surface: 'web' });
      expect(r.today!.item.id).toBe('c1');
    }
  });

  it('a free member gets a free practice in place of a paid one for the feeling', async () => {
    vi.stubEnv('CHECKIN_FOLLOW_UP_ENABLED', 'true');
    arrange(settle, 1);
    sanityFetch.mockImplementation(async (q: string) => {
      if (q.includes('"kind": _type'))
        return items.map((i) => (i.id === 'c-horizon' ? { ...i, isFree: false } : i));
      return q.includes('powerDrop') ? drops : cards;
    });
    const r = await getHetSuggestions('u1', { practice, freeOnly: true });
    expect(r.items.map((i) => i.id)).toEqual(['c-sigh', 'd-free']);
  });

  it('"A lot is going on" shows exactly the two named practices, in order', async () => {
    vi.stubEnv('CHECKIN_FOLLOW_UP_ENABLED', 'true');
    arrange(settle, 1);
    const r = await getHetSuggestions('u1', { practice });
    expect(r.items.map((i) => i.slug)).toEqual(['the-physiological-sigh', 'the-horizon-lock']);
    expect(r.items.every((i) => i.kind === 'somaticCard')).toBe(true);
    expect(r.condition).toBeNull();
  });

  it('"not sure" shows the fixed pair', async () => {
    vi.stubEnv('CHECKIN_FOLLOW_UP_ENABLED', 'true');
    arrange({ v: 1, path: 'unsure' }, 1);
    const r = await getHetSuggestions('u1', { practice });
    expect(r.items.map((i) => i.slug)).toEqual(['the-physiological-sigh', 'the-horizon-lock']);
  });

  it('fills a gap from the answer-only items when a named practice is missing', async () => {
    vi.stubEnv('CHECKIN_FOLLOW_UP_ENABLED', 'true');
    arrange(settle);
    sanityFetch.mockImplementation(async (q: string) => {
      if (q.includes('"kind": _type')) return items.filter((i) => i.slug !== 'the-horizon-lock');
      return q.includes('powerDrop') ? drops : cards;
    });
    const r = await getHetSuggestions('u1', { practice });
    expect(r.items[1]!.kind).not.toBe('practice');
    expect(r.items[0]!.slug).toBe('the-physiological-sigh');
  });

  it('falls back to the answer-only suggestions when the follow-up list cannot be loaded', async () => {
    vi.stubEnv('CHECKIN_FOLLOW_UP_ENABLED', 'true');
    arrange(settle);
    sanityFetch.mockImplementation(async (q: string) => {
      if (q.includes('"kind": _type')) return null;
      return q.includes('powerDrop') ? drops : cards;
    });
    const r = await getHetSuggestions('u1', { practice });
    expect(r.items.length).toBeGreaterThan(0);
  });

  it('a grow answer for Participation reports no condition, so the neutral reason line shows', async () => {
    // How a grow choice reorders the ranking for every kind is tested in @tnsi/core; what matters here
    // is that a Participation choice never names another condition (see the reason-line tests below).
    vi.stubEnv('CHECKIN_FOLLOW_UP_ENABLED', 'true');
    arrange({ v: 1, path: 'grow', growArea: 'participation' }, 4);
    const participationPractice = {
      ...practice,
      id: 'p-part',
      tags: ['Participation'],
    } as unknown as PracticeSummary;
    const r = await getHetSuggestions('u1', { practice: participationPractice });
    expect(r.condition).toBeNull();
  });
});

describe('getHetSuggestions: website versus app for "I\'m irritated and on edge"', () => {
  afterEach(() => vi.unstubAllEnvs());

  const rows = [
    {
      kind: 'somaticCard',
      id: 'c-cool',
      title: 'The Cool Contact Reset',
      slug: 'the-cool-contact-reset',
      description: 'c',
      patterns: [],
      isFree: true,
    },
    {
      kind: 'powerDrop',
      id: 'd-exhale',
      title: 'The Exhale Drop',
      slug: 'the-90-second-exhale-drop',
      description: 'e',
      patterns: [],
      isFree: true,
    },
    {
      kind: 'somaticCard',
      id: 'c-exhale-drop',
      title: 'The Exhale-and-Drop',
      slug: 'the-exhale-and-drop',
      description: 'x',
      patterns: [],
      isFree: true,
    },
  ];
  const angry = { v: 1, path: 'pattern', pattern: 'protective-anger-reactivity' };

  beforeEach(() => {
    vi.stubEnv('CHECKIN_FOLLOW_UP_ENABLED', 'true');
    getLatestCheckIn.mockResolvedValue({
      capacityScore: 2,
      completedDate: new Date('2026-11-25'),
      metadata: { followUp: angry },
    });
    sanityFetch.mockImplementation(async (q: string) => {
      if (q.includes('"kind": _type')) return rows;
      return q.includes('powerDrop') ? drops : cards;
    });
  });

  it("the app gets Caroline's exact pair, including the PowerDrop", async () => {
    const r = await getHetSuggestions('u1', { practice, surface: 'app' });
    expect(r.items.slice(0, 2).map((i) => i.title)).toEqual([
      'The Cool Contact Reset',
      'The Exhale Drop',
    ]);
  });

  it('the app is the default when no surface is given', async () => {
    const r = await getHetSuggestions('u1', { practice });
    expect(r.items.slice(0, 2).map((i) => i.title)).toEqual([
      'The Cool Contact Reset',
      'The Exhale Drop',
    ]);
  });

  it('the website gets two cards: The Exhale-and-Drop fills the PowerDrop slot', async () => {
    const r = await getHetSuggestions('u1', { practice, surface: 'web' });
    expect(r.items.slice(0, 2).map((i) => i.title)).toEqual([
      'The Cool Contact Reset',
      'The Exhale-and-Drop',
    ]);
    expect(r.items.some((i) => i.kind === 'powerDrop')).toBe(false);
  });
});

describe('getHetSuggestions: the website shows a second card instead of a PowerDrop', () => {
  const manyCards = [
    { id: 'c1', title: 'Heel Press', slug: 'heel-press', description: 'a', tags: ['Safety'] },
    {
      id: 'c2',
      title: 'Wall Press',
      slug: 'wall-press',
      description: 'b',
      tags: ['Safety', 'Capacity'],
    },
    { id: 'c3', title: 'Sway', slug: 'sway', description: 'c', tags: ['Capacity'] },
  ];

  beforeEach(() => {
    sanityFetch.mockImplementation(async (q: string) =>
      q.includes('powerDrop') ? drops : manyCards,
    );
  });

  it('the app is unchanged: the guided practice, a PowerDrop and one card', async () => {
    getLatestCheckIn.mockResolvedValue({ capacityScore: 3, completedDate: new Date('2026-11-25') });
    const r = await getHetSuggestions('u1', { practice, surface: 'app' });
    expect(r.items.map((i) => i.kind)).toEqual(['practice', 'powerDrop', 'somaticCard']);
  });

  it('the app is the default when no surface is given', async () => {
    getLatestCheckIn.mockResolvedValue({ capacityScore: 3, completedDate: new Date('2026-11-25') });
    const r = await getHetSuggestions('u1', { practice });
    expect(r.items.map((i) => i.kind)).toEqual(['practice', 'powerDrop', 'somaticCard']);
  });

  it('the website gets no PowerDrop and two different cards', async () => {
    for (const capacityScore of [3, 4, 5]) {
      getLatestCheckIn.mockResolvedValue({ capacityScore, completedDate: new Date('2026-11-25') });
      const r = await getHetSuggestions('u1', { practice, surface: 'web' });
      const cardRows = r.items.filter((i) => i.kind === 'somaticCard');
      expect(r.items.some((i) => i.kind === 'powerDrop')).toBe(false);
      expect(cardRows).toHaveLength(2);
      expect(cardRows[1]!.id).not.toBe(cardRows[0]!.id);
    }
  });
});

describe('getHetSuggestions: the reason line follows the card the website shows', () => {
  afterEach(() => vi.unstubAllEnvs());

  const expansionCards = [
    {
      id: 'c1',
      title: 'Rib Expansion',
      slug: 'rib-expansion',
      description: 'a',
      tags: ['Expansion'],
    },
    {
      id: 'c2',
      title: 'Weight Shift',
      slug: 'weight-shift',
      description: 'b',
      tags: ['Expansion', 'Capacity'],
    },
    { id: 'c3', title: 'Heel Press', slug: 'heel-press', description: 'c', tags: ['Safety'] },
  ];
  const participationPractice = {
    id: 'p-part',
    title: 'The Empty Chair',
    description: 'x',
    tags: ['Participation'],
    isFree: false,
  } as unknown as PracticeSummary;

  const arrange = (capacityScore: number, followUp?: unknown) => {
    getLatestCheckIn.mockResolvedValue({
      capacityScore,
      completedDate: new Date('2026-11-25'),
      metadata: followUp ? { followUp } : {},
    });
    sanityFetch.mockImplementation(async (q: string) =>
      q.includes('powerDrop') ? drops : expansionCards,
    );
  };

  it('at answer 5 the website line describes the first card, not the hidden practice', async () => {
    arrange(5);
    const web = await getHetSuggestions('u1', { practice: participationPractice, surface: 'web' });
    expect(web.condition).toBe('Expansion');
    expect(hetWhyLine(web.condition)).not.toBe(HET_WHY_FALLBACK);
  });

  it('the app is unchanged: its line still follows the first suggestion (the practice)', async () => {
    arrange(5);
    const app = await getHetSuggestions('u1', { practice: participationPractice, surface: 'app' });
    expect(app.condition).toBe('Participation');
    expect(hetWhyLine(app.condition)).toBe(HET_WHY_FALLBACK);
    const dflt = await getHetSuggestions('u1', { practice: participationPractice });
    expect(dflt.condition).toBe('Participation');
  });

  it('when the member chose "Show up more fully in my life" the line is always the neutral one', async () => {
    vi.stubEnv('CHECKIN_FOLLOW_UP_ENABLED', 'true');
    const participation = { v: 1, path: 'grow', growArea: 'participation' };
    for (const capacityScore of [3, 4, 5]) {
      arrange(capacityScore, participation);
      for (const surface of ['web', 'app'] as const) {
        const r = await getHetSuggestions('u1', { practice: participationPractice, surface });
        expect(r.condition).toBeNull();
        expect(hetWhyLine(r.condition)).toBe(HET_WHY_FALLBACK);
      }
    }
  });

  it('the exception is only for that choice: Explore what is possible now follows the card', async () => {
    vi.stubEnv('CHECKIN_FOLLOW_UP_ENABLED', 'true');
    arrange(4, { v: 1, path: 'grow', growArea: 'expansion' });
    const web = await getHetSuggestions('u1', { practice: participationPractice, surface: 'web' });
    expect(web.condition).toBe('Expansion');
  });

  it('with the follow-up off, a stored Participation choice changes nothing', async () => {
    arrange(5, { v: 1, path: 'grow', growArea: 'participation' });
    const web = await getHetSuggestions('u1', { practice: participationPractice, surface: 'web' });
    expect(web.condition).toBe('Expansion');
  });
});

describe('getHetSuggestions: a later check-in the same day', () => {
  const twoCards = [
    { id: 'c1', title: 'Heel Press', slug: 'heel-press', description: 'z', tags: ['Safety'] },
    { id: 'c2', title: 'Wall Press', slug: 'wall-press', description: 'z', tags: ['Safety'] },
  ];
  const later = {
    capacityScore: 1,
    completedDate: new Date('2026-11-18'),
    isPrimary: false,
    id: 'later',
  };

  const arrange = () => {
    getTodayCandidates.mockResolvedValue([]);
    sanityFetch.mockImplementation(async (q: string) => (q.includes('powerDrop') ? [] : twoCards));
    getLatestCheckIn.mockResolvedValue(later);
  };

  it('leads with something not shown earlier today', async () => {
    arrange();
    const first = (await getHetSuggestions('u1', { practice })).today!.item.id;
    shownEarlier.mockResolvedValue(new Set([first]));
    const again = (await getHetSuggestions('u1', { practice })).today!.item.id;
    expect(again).not.toBe(first);
  });

  it('lets an earlier card repeat when nothing new is left', async () => {
    arrange();
    shownEarlier.mockResolvedValue(new Set(['c1', 'c2']));
    const r = await getHetSuggestions('u1', { practice });
    expect(r.items.map((i) => i.id).sort()).toEqual(['c1', 'c2']);
  });
});

describe('getHetSuggestions for "A lot is going on" and "I\'m feeling unsettled"', () => {
  const SHORT = ['short-practice', 'c1', 'd-free', 'd-paid'];
  const users = Array.from({ length: 60 }, (_, i) => `u${i}`);
  const run = (capacityScore: number, options: Record<string, unknown> = {}) => {
    getLatestCheckIn.mockResolvedValue({
      capacityScore,
      completedDate: new Date('2026-11-18'),
      ...at,
    });
    return Promise.all(users.map((u) => getHetSuggestions(u, { practice, ...options })));
  };

  it.each([1, 2])(
    "answer %s: Today's Practice can be a short practice, a card or a PowerDrop, never anything else",
    async (answer) => {
      const seen = new Set((await run(answer)).map((r) => r.today!.item.id));
      expect([...seen].sort()).toEqual([...SHORT].sort());
    },
  );

  it('the app leads with it, and only a guided practice carries its details', async () => {
    for (const r of await run(1)) {
      expect(r.items[0]).toEqual(r.today!.item);
      expect(r.today!.practice?.id ?? null).toBe(
        r.today!.item.kind === 'practice' ? r.today!.item.id : null,
      );
    }
  });

  it('the website never gets a PowerDrop and does not repeat it in the list beside it', async () => {
    for (const answer of [1, 2])
      for (const r of await run(answer, { surface: 'web' })) {
        const all = [r.today!.item, ...r.items];
        expect(all.some((i) => i.kind === 'powerDrop')).toBe(false);
        expect(new Set(all.map((i) => i.id)).size).toBe(all.length);
      }
  });

  it('"A lot is going on" is offered short choices only', async () => {
    for (const r of await run(1)) {
      expect(r.items).toHaveLength(3);
      for (const i of r.items) expect(SHORT).toContain(i.id);
    }
  });

  it('"unsettled" also gets one gentle reflection or longer recording, last', async () => {
    const last = new Set<string>();
    for (const r of await run(2)) {
      expect(r.items).toHaveLength(3);
      last.add(r.items[2]!.id);
      for (const i of r.items.slice(0, 2)) expect(SHORT).toContain(i.id);
    }
    expect([...last].sort()).toEqual(['gentle-tool', 'recording']);
  });

  it('a free member is only offered free items', async () => {
    for (const answer of [1, 2])
      for (const r of await run(answer, { freeOnly: true }))
        for (const i of [r.today!.item, ...r.items])
          expect(['short-practice', 'recording', 'd-free']).toContain(i.id);
  });

  it('what was finished in the last week comes after what was not', async () => {
    getRecentlyDoneIds.mockResolvedValue(new Set(['short-practice', 'd-free', 'd-paid']));
    for (const r of await run(1)) expect(r.today!.item.id).toBe('c1');
    expect(getRecentlyDoneIds).toHaveBeenCalledWith('u0', at.completedAt);
  });

  it('still suggests a guided practice when the CMS returns nothing', async () => {
    sanityFetch.mockResolvedValue(null);
    for (const r of await run(1)) expect(r.today!.item.id).toBe('short-practice');
  });
});
