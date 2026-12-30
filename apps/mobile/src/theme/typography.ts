import type { TextStyle } from 'react-native';

/**
 * The website's two typefaces (apps/web/src/app/layout.tsx): Cormorant Garamond for titles and Inter
 * for everything else. Each weight and italic is its own file, loaded once in `hooks/useBrandFonts`,
 * so a face is chosen by name - `fontWeight` and `fontStyle` on their own would make the phone slant
 * or thicken the regular face artificially. Text components pass their style through `brandFont`,
 * which turns those two properties into the matching real face.
 */
export const fontFamily = {
  serif: 'CormorantGaramond_500Medium',
  serifStrong: 'CormorantGaramond_600SemiBold',
  serifItalic: 'CormorantGaramond_500Medium_Italic',
  system: 'Inter_400Regular',
  systemMedium: 'Inter_500Medium',
  systemStrong: 'Inter_600SemiBold',
  systemItalic: 'Inter_400Regular_Italic',
} as const;

/**
 * Cormorant Garamond is drawn smaller and narrower than the serif each phone supplies, which every
 * size in the app was chosen for. Enlarged by this much a title takes the same width as before.
 */
const SERIF_SCALE = 1.16;

/** Its tails need this much room; Android cuts them off a last line set tighter. */
const SERIF_LINE = 1.15;

const isSerif = (family: string | undefined) => family?.startsWith('CormorantGaramond') ?? false;

/** The same style with its real brand face, and serif sizes adjusted (see SERIF_SCALE and SERIF_LINE). */
export function brandFont(style: TextStyle): TextStyle {
  const { fontWeight, fontStyle, ...rest } = style;
  const serif = isSerif(rest.fontFamily);
  const italic = fontStyle === 'italic';
  const weight = fontWeight === 'bold' ? 700 : Number(fontWeight ?? 0) || 0;

  let family = rest.fontFamily;
  if (italic) family = serif ? fontFamily.serifItalic : fontFamily.systemItalic;
  else if (weight >= 600) family = serif ? fontFamily.serifStrong : fontFamily.systemStrong;
  else if (weight === 500 && !serif) family = fontFamily.systemMedium;

  if (!serif || !rest.fontSize) return { ...rest, fontFamily: family };
  const fontSize = Math.round(rest.fontSize * SERIF_SCALE);
  return {
    ...rest,
    fontFamily: family,
    fontSize,
    // Its default numerals are old-style: a 1 reads as a capital I. These stand at full height.
    fontVariant: ['lining-nums'],
    ...(rest.lineHeight
      ? { lineHeight: Math.max(rest.lineHeight, Math.ceil(fontSize * SERIF_LINE)) }
      : null),
  };
}

export const typography = {
  display: {
    fontFamily: fontFamily.serif,
    fontSize: 30,
    lineHeight: 36,
  },
  heading: {
    fontFamily: fontFamily.serifStrong,
    fontSize: 20,
    lineHeight: 26,
  },
  body: {
    fontFamily: fontFamily.system,
    fontSize: 16,
    lineHeight: 24,
  },
  label: {
    fontFamily: fontFamily.systemMedium,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.1,
  },
  caption: {
    fontFamily: fontFamily.system,
    fontSize: 12,
    lineHeight: 16,
  },
} as const;
