import { describe, expect, it } from 'vitest';
import { decideLockedMatch, LOCKED_MATCH_MIN_ANSWER } from './locked-match';

const paid = { id: 'paid', isFree: false };
const free = { id: 'free', isFree: true };

describe('decideLockedMatch (the quiet members-only line for free members)', () => {
  it('names the best paid match for answers 3, 4 and 5', () => {
    for (const capacityScore of [3, 4, 5]) {
      expect(decideLockedMatch({ capacityScore, best: paid, freePrimaryId: 'other' })).toBe(paid);
    }
  });

  it('never after a low answer (1-2): someone overwhelmed gets a free practice and nothing else', () => {
    expect(LOCKED_MATCH_MIN_ANSWER).toBe(3);
    for (const capacityScore of [1, 2]) {
      expect(decideLockedMatch({ capacityScore, best: paid, freePrimaryId: 'other' })).toBeNull();
    }
  });

  it('nothing when there is no best match, it is already free, or it is the practice they were given', () => {
    expect(decideLockedMatch({ capacityScore: 4, best: null, freePrimaryId: null })).toBeNull();
    expect(decideLockedMatch({ capacityScore: 4, best: free, freePrimaryId: 'x' })).toBeNull();
    expect(decideLockedMatch({ capacityScore: 4, best: paid, freePrimaryId: 'paid' })).toBeNull();
  });
});
