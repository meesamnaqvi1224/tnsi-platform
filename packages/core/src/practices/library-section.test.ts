import { describe, expect, it } from 'vitest';
import {
  LIBRARY_SECTIONS,
  LIBRARY_SECTION_TITLES,
  isLibrarySection,
  librarySectionOf,
} from './library-section';

describe('library sections', () => {
  it("uses Caroline's six titles, in her order", () => {
    expect(LIBRARY_SECTIONS.map((s) => LIBRARY_SECTION_TITLES[s])).toEqual([
      'PowerDrops',
      'Somatic Tools',
      'Reflection Tools',
      'Self-Talk Scripts',
      'Guided Meditations',
      'Rituals/Practices',
    ]);
  });

  it('recognises only the six keys', () => {
    expect(isLibrarySection('powerdrops')).toBe(true);
    expect(isLibrarySection('PowerDrops')).toBe(false);
    expect(isLibrarySection(undefined)).toBe(false);
  });
});

describe('librarySectionOf', () => {
  it('follows the CMS field when it holds one of the six keys', () => {
    expect(librarySectionOf({ contentType: 'meditation', librarySection: 'powerdrops' })).toBe(
      'powerdrops',
    );
    expect(
      librarySectionOf({
        contentType: 'interactive',
        interactiveKey: 'exercise:trigger-map',
        librarySection: 'rituals-practices',
      }),
    ).toBe('rituals-practices');
  });

  it('ignores an unknown CMS value and falls back to the default', () => {
    expect(librarySectionOf({ contentType: 'meditation', librarySection: 'Somatic Cards' })).toBe(
      'guided-meditations',
    );
  });

  it('puts guided exercises, reflection tools and journals under Reflection Tools', () => {
    expect(
      librarySectionOf({
        contentType: 'interactive',
        interactiveKey: 'exercise:one-true-sentence',
      }),
    ).toBe('reflection-tools');
    expect(librarySectionOf({ contentType: 'journal' })).toBe('reflection-tools');
  });

  it('puts other interactive practices under Rituals/Practices', () => {
    expect(
      librarySectionOf({ contentType: 'interactive', interactiveKey: 'the-return-path' }),
    ).toBe('rituals-practices');
    expect(
      librarySectionOf({ contentType: 'interactive', interactiveKey: 'the-empty-chair' }),
    ).toBe('rituals-practices');
  });

  it('puts recordings under Guided Meditations', () => {
    for (const contentType of ['meditation', 'audio', 'video', 'breathwork', 'movement']) {
      expect(librarySectionOf({ contentType })).toBe('guided-meditations');
    }
  });
});
