import { getPalette } from './active';
import type { Palette } from './palettes';

/**
 * App palette. Each token resolves against the active theme (see ./palettes
 * for what each name means now). Read tokens at render time or inside a
 * `createStyles` factory - never copy one into a module-level constant, or it
 * stays on the theme that was active at start-up.
 */
type ColorKey = Exclude<keyof Palette, 'home' | 'isDark'>;

const keys: ColorKey[] = [
  'navy',
  'navyDark',
  'cream',
  'creamMuted',
  'charcoal',
  'bronze',
  'bronzeText',
  'bronzeMuted',
  'white',
  'error',
  'success',
  'border',
  'onFill',
  'seasonal',
  'artwork',
  'artworkText',
  'onDark',
  'onDarkMuted',
];

export const colors = {} as { readonly [K in ColorKey]: string };
for (const key of keys) {
  Object.defineProperty(colors, key, { get: () => getPalette()[key], enumerable: true });
}

export type ColorToken = ColorKey;
