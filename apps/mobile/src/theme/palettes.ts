/**
 * The two seasonal looks a member can choose between (Profile → Appearance).
 * Approved by the owner on 11 Dec 2026 from two mockups: "Evergreen Christmas
 * (White Edition)" and "Midnight Christmas".
 *
 * Every screen reads colours through `colors` (./colors) and `home`
 * (components/home/homeTheme), and both now resolve against the active palette
 * here. The token names are the app's long-standing ones, so they describe a
 * role, not a literal colour:
 *   navy      - headings, strong text and primary fills (ivory in Midnight)
 *   onFill    - text and icons sitting on a `navy` fill
 *   cream     - the page background
 *   white     - raised surfaces: cards, fields, buttons
 *   charcoal  - secondary text
 *   navyDark  - always-dark backdrops (video, breathing session) in both themes
 *   artwork / artworkText - the fixed TNSI navy and gold of placeholder artwork
 *   onDark / onDarkMuted - fixed light text for photos, video and always-dark screens (breathing)
 *               (PowerDrops, somatic image frames); the same in both themes
 */
export type ThemeId = 'evergreen' | 'midnight';

export const THEME_IDS: readonly ThemeId[] = ['evergreen', 'midnight'];
export const DEFAULT_THEME: ThemeId = 'evergreen';

export interface Palette {
  navy: string;
  navyDark: string;
  cream: string;
  creamMuted: string;
  charcoal: string;
  bronze: string;
  /** Bronze for words: deep enough to read at small sizes (WCAG AA) where `bronze` is not. */
  bronzeText: string;
  bronzeMuted: string;
  white: string;
  error: string;
  success: string;
  border: string;
  onFill: string;
  seasonal: string;
  artwork: string;
  artworkText: string;
  onDark: string;
  onDarkMuted: string;
  /** Home's own aliases (components/home/homeTheme). */
  home: {
    /** The page behind the cards: a breath off `page`, so white cards lift from it. */
    ground: string;
    page: string;
    navy: string;
    ink: string;
    bronze: string;
    bronzeText: string;
    bronzeTint: string;
    border: string;
    cool: string;
  };
  isDark: boolean;
}

export const palettes: Record<ThemeId, Palette> = {
  evergreen: {
    navy: '#1F4D3A',
    navyDark: '#0B1526',
    cream: '#FDFCFA',
    creamMuted: '#F9F8F5',
    charcoal: '#5B6B7A',
    bronze: '#A9843A',
    bronzeText: '#8A6826',
    bronzeMuted: '#C9AE78',
    white: '#FFFFFF',
    error: '#B3432B',
    success: '#3E5C3A',
    border: '#E4E0D8',
    onFill: '#FFFFFF',
    seasonal: '#7A1E2B',
    artwork: '#14253D',
    artworkText: '#C9A76B',
    onDark: '#FFFFFF',
    onDarkMuted: '#F7F9FB',
    home: {
      ground: '#FDFCFA',
      page: '#FFFFFF',
      navy: '#1F4D3A',
      ink: '#5B6B7A',
      bronze: '#A9843A',
      bronzeText: '#8A6826',
      bronzeTint: '#F6EFE1',
      border: '#E4E0D8',
      cool: '#F9F8F5',
    },
    isDark: false,
  },
  midnight: {
    navy: '#F2EFEA',
    navyDark: '#0B1526',
    cream: '#0F1C2E',
    creamMuted: '#162447',
    charcoal: '#B4C0D0',
    bronze: '#C9A452',
    bronzeText: '#C9A452',
    bronzeMuted: '#8F7536',
    white: '#162447',
    error: '#E8826F',
    success: '#8DB38A',
    border: '#2A3C60',
    onFill: '#0F1C2E',
    seasonal: '#A33446',
    artwork: '#14253D',
    artworkText: '#C9A76B',
    onDark: '#FFFFFF',
    onDarkMuted: '#F7F9FB',
    home: {
      ground: '#0F1C2E',
      page: '#0F1C2E',
      navy: '#F2EFEA',
      ink: '#B4C0D0',
      bronze: '#C9A452',
      bronzeText: '#C9A452',
      bronzeTint: '#1E2D4D',
      border: '#2A3C60',
      cool: '#162447',
    },
    isDark: true,
  },
};
