/**
 * The six titles Caroline organises her practices under (her "App Content Check: Corrections
 * Needed", 23 Dec 2026). The order here is her order, and the order the Practices page shows them.
 *
 * Two of them are their own collections with their own content type: PowerDrops (`powerDrop`
 * documents, plus any practice placed under PowerDrops) and Somatic Tools (the Somatic Card
 * series). The other four are made of ordinary practices.
 */
export const LIBRARY_SECTIONS = [
  'powerdrops',
  'somatic-tools',
  'reflection-tools',
  'self-talk-scripts',
  'guided-meditations',
  'rituals-practices',
] as const;

export type LibrarySection = (typeof LIBRARY_SECTIONS)[number];

/** Caroline's exact titles. */
export const LIBRARY_SECTION_TITLES: Record<LibrarySection, string> = {
  powerdrops: 'PowerDrops',
  'somatic-tools': 'Somatic Tools',
  'reflection-tools': 'Reflection Tools',
  'self-talk-scripts': 'Self-Talk Scripts',
  'guided-meditations': 'Guided Meditations',
  'rituals-practices': 'Rituals/Practices',
};

export function isLibrarySection(value: unknown): value is LibrarySection {
  return typeof value === 'string' && (LIBRARY_SECTIONS as readonly string[]).includes(value);
}

/**
 * The title a practice is listed under. The CMS field `librarySection` decides when it is set;
 * otherwise it follows from what the practice is, so a new practice lands somewhere sensible
 * without anyone setting the field:
 *
 * - a guided exercise or reflection tool (`interactiveKey` `exercise:<slug>`) or a journal: Reflection Tools;
 * - any other interactive practice (The Return Path, The Empty Chair, 90-Second Reset): Rituals/Practices;
 * - a recording (meditation, audio, video, breathwork, movement): Guided Meditations.
 *
 * Self-Talk Scripts and Somatic Tools are only ever reached by setting the field.
 */
export function librarySectionOf(practice: {
  contentType: string;
  interactiveKey?: string | null;
  librarySection?: unknown;
}): LibrarySection {
  if (isLibrarySection(practice.librarySection)) return practice.librarySection;
  if (practice.contentType === 'journal') return 'reflection-tools';
  if (practice.contentType === 'interactive') {
    return practice.interactiveKey?.startsWith('exercise:')
      ? 'reflection-tools'
      : 'rituals-practices';
  }
  return 'guided-meditations';
}
