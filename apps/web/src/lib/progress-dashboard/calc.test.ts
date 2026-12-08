import { describe, expect, it } from 'vitest';
import sample from './sample-data.fixture.json';
import { buildView, londonToday, shortDate, syncedLabel } from './calc';
import type { ProgressData } from './types';

// The data embedded in the approved design file, as it stood on 7 Dec 2026.
const data = sample as unknown as ProgressData;
const view = buildView(data, '2026-12-07');

describe('buildView with the design file sample (7 Dec 2026)', () => {
  it('matches the numbers the brief expects', () => {
    expect(view.total).toBe(28);
    expect(view.pct).toBe(70);
    expect(view.count.Live).toBe(15);
    expect(view.checklistTitle).toBe('5 of 15 done');
    expect(view.decisionsTitle).toBe('9 open');
    expect(view.must).toHaveLength(3);
  });

  it('counts 8 days to launch on Tuesday 15 Dec', () => {
    expect(view.daysLeft).toBe(8);
    expect(view.launchLine).toBe('Tuesday 15 Dec');
    expect(view.title).toBe('Road to launch: 15 December 2026');
  });

  it('is At risk because of open must-fix problems and old decisions', () => {
    expect(view.status).toBe('At risk');
    expect(view.why).toContain('3 must-fix problems open.');
    expect(view.why).toContain('decisions waiting 7+ days.');
  });

  it('colours days waiting grey under 3, amber 3 to 6, red 7 or more', () => {
    const decisions = ['2026-12-06', '2026-12-04', '2026-12-01', '2026-11-30'].map((r, i) => ({
      q: `Q${i}`,
      r,
      st: 'Waiting',
    }));
    const v = buildView({ ...data, decisions }, '2026-12-07');
    expect(v.decisions.map((d) => [d.age, d.cls])).toEqual([
      [7, 'd3'],
      [6, 'd2'],
      [3, 'd2'],
      [1, 'd1'],
    ]);
    // Oldest first, and the real sample follows the same rule.
    expect(
      view.decisions.every((d) =>
        d.age >= 7 ? d.cls === 'd3' : d.age >= 3 ? d.cls === 'd2' : d.cls === 'd1',
      ),
    ).toBe(true);
  });

  it('puts done checklist items first and keeps the members card empty before launch', () => {
    expect(view.checklist.slice(0, 5).every((c) => c.d)).toBe(true);
    expect(view.members.live).toBe(false);
    expect(view.members.eyebrow).toBe('After launch · from 15 Dec');
  });

  it('shows the six newest changes, newest first', () => {
    expect(view.changes).toHaveLength(6);
    expect(view.changes[0]?.date).toBe('4 Dec');
  });
});

describe('status rules', () => {
  const base: ProgressData = { ...data, issues: [], decisions: [], features: [] };
  const feature = (s: 'Planned' | 'Tested' | 'Live', c: boolean) => ({
    o: 1,
    f: 'X',
    a: 'Practices',
    s,
    t: [],
    r: 'Passed',
    c,
    n: '',
  });

  it('is On track when nothing is open and launch-critical work is tested', () => {
    const v = buildView({ ...base, features: [feature('Live', true)] }, '2026-12-07');
    expect(v.status).toBe('On track');
    expect(v.why).toBe('Everything launch-critical is tested or live.');
  });

  it('is Blocked with 3 days or fewer left and a launch-critical feature still Planned', () => {
    const v = buildView({ ...base, features: [feature('Planned', true)] }, '2026-12-12');
    expect(v.status).toBe('Blocked');
  });

  it('is At risk with 7 days or fewer left and a launch-critical feature below Tested', () => {
    const v = buildView(
      { ...base, features: [{ ...feature('Live', true), s: 'Built' }] },
      '2026-12-08',
    );
    expect(v.status).toBe('At risk');
  });

  it('ignores Decided decisions and Fixed issues', () => {
    const v = buildView(
      {
        ...base,
        features: [feature('Live', false)],
        decisions: [{ q: 'Done', r: '2026-11-01', st: 'Decided' }],
        issues: [
          { i: 'Gone', s: 'Must fix before launch', a: 'Practices', d: ['Web'], st: 'Fixed' },
        ],
      },
      '2026-12-07',
    );
    expect(v.status).toBe('On track');
    expect(v.decisions).toHaveLength(0);
    expect(v.must).toHaveLength(0);
  });
});

describe('dates', () => {
  it('calculates today in Europe/London, not UTC', () => {
    // 23:30 UTC on 7 Jun is already 8 Jun in London (BST).
    expect(londonToday(new Date('2026-06-07T23:30:00Z'))).toBe('2026-06-08');
    expect(londonToday(new Date('2026-12-07T23:30:00Z'))).toBe('2026-12-07');
  });

  it('formats short dates and the sync stamp', () => {
    expect(shortDate('2026-12-04')).toBe('4 Dec');
    expect(syncedLabel('2026-12-07T21:30:00+05:30')).toBe('7 Dec 2026, 16:00 UK');
  });

  it('shows members from launch day', () => {
    const v = buildView(
      { ...data, members: { trials: 4, conversion: 25, active: 3 } },
      '2026-12-15',
    );
    expect(v.members.live).toBe(true);
    expect(v.members.summary.trials).toBe(4);
    expect(v.daysLeft).toBe(0);
  });
});
