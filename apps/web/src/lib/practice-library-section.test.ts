import { describe, expect, it, vi } from 'vitest';

vi.mock('@tnsi/db', () => ({ db: {}, practices: {} }));

const { practiceLibrarySection } = await import('./practices');

describe('practiceLibrarySection', () => {
  it('uses the title set in the CMS', () => {
    expect(
      practiceLibrarySection({
        contentType: 'interactive',
        interactiveKey: 'ninety-second-reset',
        sanityData: { librarySection: 'powerdrops' },
      }),
    ).toBe('powerdrops');
  });

  it('falls back to the default when the CMS has none, or an unknown one', () => {
    expect(
      practiceLibrarySection({
        contentType: 'interactive',
        interactiveKey: 'exercise:support-plan',
        sanityData: {},
      }),
    ).toBe('reflection-tools');
    expect(
      practiceLibrarySection({
        contentType: 'meditation',
        interactiveKey: null,
        sanityData: { librarySection: 'nope' },
      }),
    ).toBe('guided-meditations');
  });

  it('copes with a locked practice whose CMS document was withheld', () => {
    expect(
      practiceLibrarySection({
        contentType: 'interactive',
        interactiveKey: 'the-empty-chair',
        sanityData: null,
      }),
    ).toBe('rituals-practices');
  });
});
