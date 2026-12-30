import { getPalette, palettes, radius, type Palette } from '@/theme';

/**
 * The Home screen's own colour names, now resolved against the active theme
 * (see theme/palettes). Read at render time or inside a `createStyles` factory.
 */
type HomeKey = keyof Palette['home'];

export const home = {} as { readonly [K in HomeKey]: string };
for (const key of Object.keys(palettes.evergreen.home) as HomeKey[]) {
  Object.defineProperty(home, key, { get: () => getPalette().home[key], enumerable: true });
}

/**
 * The surface every card shares: a generous corner and a soft, wide shadow instead of an outline. The
 * dark theme keeps a hairline, because a shadow cannot be seen on it.
 */
export const homeCardStyle = {
  get borderWidth() {
    return getPalette().isDark ? 1 : 0;
  },
  get borderColor() {
    return home.border;
  },
  borderRadius: radius.xl,
  get boxShadow() {
    return getPalette().isDark
      ? '0 4px 12px rgba(0, 0, 0, 0.25)'
      : '0 1px 2px rgba(31, 45, 38, 0.05), 0 12px 28px -10px rgba(31, 45, 38, 0.16)';
  },
};
