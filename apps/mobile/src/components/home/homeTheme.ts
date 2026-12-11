import { getPalette } from '@/theme';

/**
 * The Home screen's own colour names, now resolved against the active theme
 * (see theme/palettes). Read at render time or inside a `createStyles` factory.
 */
type HomeKey = 'page' | 'navy' | 'ink' | 'bronze' | 'bronzeTint' | 'border' | 'cool';

export const home = {} as { readonly [K in HomeKey]: string };
for (const key of ['page', 'navy', 'ink', 'bronze', 'bronzeTint', 'border', 'cool'] as HomeKey[]) {
  Object.defineProperty(home, key, { get: () => getPalette().home[key], enumerable: true });
}

/** The surface every Home card shares: a visible 1 px border, a 14 px corner and only a hint of shadow. */
export const homeCardStyle = {
  borderWidth: 1,
  get borderColor() {
    return home.border;
  },
  borderRadius: 14,
  get shadowColor() {
    return getPalette().isDark ? '#000000' : home.navy;
  },
  shadowOffset: { width: 0, height: 4 },
  get shadowOpacity() {
    return getPalette().isDark ? 0.25 : 0.05;
  },
  shadowRadius: 10,
  elevation: 1,
};
