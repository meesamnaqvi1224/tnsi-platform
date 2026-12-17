import { describe, expect, it } from 'vitest';
import {
  interactiveKeyProblem,
  practicePublishProblems,
  practiceTagProblems,
} from './practice-rules';

const ok = { status: 'published', tags: ['Participation', 'Capacity'], freeAccess: false };

describe('practice rules', () => {
  it('accepts a complete published practice, main condition first', () => {
    expect(practicePublishProblems(ok)).toEqual([]);
  });

  it('rejects tags that are not Developmental Conditions, or repeated', () => {
    expect(practiceTagProblems(['Safety', 'Breath'])).toHaveLength(1);
    expect(practiceTagProblems(['safety'])).toHaveLength(1); // exact spelling, as the Studio offers
    expect(practiceTagProblems(['Safety', 'Safety'])).toEqual(['A condition is listed twice.']);
  });

  it('needs a condition and a free or paid setting once published', () => {
    expect(practicePublishProblems({ ...ok, tags: [], freeAccess: null })).toHaveLength(2);
  });

  it('lets a draft be incomplete, but not mis-tagged', () => {
    expect(practicePublishProblems({ status: 'draft', tags: [] })).toEqual([]);
    expect(practicePublishProblems({ status: 'draft', tags: ['Breath'] })).toHaveLength(1);
  });

  it('accepts the special interactive practices and any well-formed exercise key', () => {
    for (const key of [
      'the-return-path',
      '90-second-reset',
      'the-empty-chair',
      'exercise:one-true-sentence',
    ])
      expect(interactiveKeyProblem(key)).toBeNull();
    for (const key of ['exercise:', 'exercise:One True', 'return-path', 'exercise:x--y'])
      expect(interactiveKeyProblem(key)).not.toBeNull();
  });
});
