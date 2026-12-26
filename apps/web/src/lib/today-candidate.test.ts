import { describe, expect, it, vi } from 'vitest';
import { isShortBodyPractice } from '@tnsi/core';

vi.mock('@tnsi/db', () => ({ db: {}, practices: {} }));

import { toTodayCandidate, type PracticeSummary } from './practices';

const row = (over: Partial<PracticeSummary>): PracticeSummary => ({
  id: 'p1',
  title: 'P',
  description: null,
  contentType: 'meditation',
  mediaUrl: null,
  interactiveKey: null,
  thumbnailUrl: null,
  durationSeconds: 180,
  category: null,
  tags: ['Safety'],
  difficulty: 1,
  isFree: false,
  ...over,
});
const short = (over: Partial<PracticeSummary>, section: string | null = null) =>
  isShortBodyPractice(toTodayCandidate(row(over), section));

describe('toTodayCandidate', () => {
  it('a recording counts as short up to exactly five minutes, and not without a length', () => {
    expect(short({})).toBe(true);
    expect(short({ durationSeconds: 300 })).toBe(true);
    expect(short({ durationSeconds: 301 })).toBe(false);
    expect(short({ durationSeconds: null })).toBe(false);
  });

  it('exercises and journals are written; other interactive practices are not', () => {
    const exercise = { contentType: 'interactive', interactiveKey: 'exercise:trigger-map' };
    expect(short(exercise)).toBe(false);
    expect(short({ contentType: 'journal' })).toBe(false);
    expect(short({ contentType: 'interactive', interactiveKey: '90-second-reset' })).toBe(true);
    // Listed under PowerDrops in the CMS, so it counts.
    expect(short(exercise, 'powerdrops')).toBe(true);
  });

  it('keeps the row it was made from, unchanged', () => {
    const r = row({});
    expect(toTodayCandidate(r, null).row).toBe(r);
  });
});
