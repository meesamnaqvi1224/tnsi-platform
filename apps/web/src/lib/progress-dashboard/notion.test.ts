import { describe, expect, it } from 'vitest';
import {
  mapChecklist,
  mapContent,
  mapDecisions,
  mapFeatures,
  mapIssues,
  mapMilestones,
  type NotionRow,
} from './notion';

const t = (s: string) => [{ plain_text: s }];
const row = (properties: Record<string, unknown>): NotionRow => ({ properties });

describe('Notion row mapping', () => {
  it('maps a feature row to the dashboard shape', () => {
    const [f] = mapFeatures([
      row({
        Feature: { title: t('Daily check-in') },
        Area: { select: { name: 'Check-in & suggestions' } },
        Stage: { select: { name: 'Live' } },
        'Tested on': { multi_select: [{ name: 'Web' }, { name: 'Android' }] },
        'Test result': { select: { name: 'Passed' } },
        'Launch critical': { checkbox: true },
        Note: { rich_text: t('Verified') },
        Order: { number: 5 },
      }),
    ]);
    expect(f).toEqual({
      o: 5,
      f: 'Daily check-in',
      a: 'Check-in & suggestions',
      s: 'Live',
      t: ['Web', 'Android'],
      r: 'Passed',
      c: true,
      n: 'Verified',
    });
  });

  it('falls back safely for empty properties and skips untitled rows', () => {
    const out = mapFeatures([
      row({ Feature: { title: t('Bare') } }),
      row({ Feature: { title: [] } }),
    ]);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ s: 'Planned', r: 'Not yet tested', c: false, t: [], n: '' });
  });

  it('keeps unnumbered rows after numbered ones', () => {
    const out = mapChecklist([
      row({ Item: { title: t('B') } }),
      row({ Item: { title: t('A') }, Order: { number: 1 } }),
    ]);
    expect(out.find((c) => c.i === 'A')!.o).toBeLessThan(out.find((c) => c.i === 'B')!.o);
  });

  it('reads dates as YYYY-MM-DD and drops rows without one', () => {
    const out = mapMilestones([
      row({
        Milestone: { title: t('Launch') },
        Date: { date: { start: '2026-12-15T09:00:00.000Z' } },
        Done: { checkbox: false },
      }),
      row({ Milestone: { title: t('No date') }, Date: { date: null } }),
    ]);
    expect(out).toEqual([{ m: 'Launch', d: '2026-12-15', x: false }]);
  });

  it('treats a decision with no status as waiting and an issue with no status as open', () => {
    expect(
      mapDecisions([
        row({ Decision: { title: t('Q') }, Raised: { date: { start: '2026-12-01' } } }),
      ])[0]!.st,
    ).toBe('Waiting');
    expect(mapIssues([row({ Issue: { title: t('I') } })])[0]).toMatchObject({
      st: 'Open',
      s: 'Can wait',
      d: [],
    });
  });

  it('keeps an empty Total as null so no progress bar is drawn', () => {
    const [c] = mapContent([
      row({ Content: { title: t('Published practices') }, Done: { number: 35 } }),
    ]);
    expect(c).toMatchObject({ d: 35, t: null });
  });
});
