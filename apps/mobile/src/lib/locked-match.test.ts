import { describe, expect, it } from 'vitest';
import { lockedMatchLine } from './locked-match';
import { withCheckInApplied } from './today-after-check-in';
import type { CheckIn, TodayResponse } from '@/api/types';

const checkIn = { id: 'today' } as unknown as CheckIn;
const match = { id: 'p1', title: ' The Body Softening Experience ' };

describe('lockedMatchLine', () => {
  it('names the members-only match once today’s check-in is in', () => {
    expect(lockedMatchLine({ checkIn, lockedMatch: match })).toBe(
      'Your best match today is members-only: The Body Softening Experience.',
    );
  });

  it('shows nothing without a check-in, without a match, or from an older server', () => {
    expect(lockedMatchLine({ checkIn: null, lockedMatch: match })).toBeNull();
    expect(lockedMatchLine({ checkIn, lockedMatch: null })).toBeNull();
    expect(lockedMatchLine({ checkIn })).toBeNull();
    expect(lockedMatchLine({ checkIn, lockedMatch: { id: 'x', title: '  ' } })).toBeNull();
  });

  it('is cleared right after a new check-in, so an earlier match never shows against the new answer', () => {
    const before = {
      date: 'd',
      checkIn: null,
      practices: [],
      todayPractice: null,
      lockedMatch: match,
    } as unknown as TodayResponse;
    expect(withCheckInApplied(before, checkIn).lockedMatch).toBeNull();
  });
});
