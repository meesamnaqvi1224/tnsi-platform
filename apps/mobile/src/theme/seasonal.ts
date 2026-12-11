import type { ImageSourcePropType } from 'react-native';
import { getThemeId } from './active';
import type { ThemeId } from './palettes';

/**
 * Decorative images for each theme, generated in Magnific on 11 Dec 2026 for
 * the Christmas themes (owner-approved). Purely decorative: screen readers skip
 * them, and none of them replaces a practice, card or collection image - those
 * stay Caroline's content.
 */
interface SeasonalImages {
  /** Home masthead photograph; its left side stays calm so the welcome text reads on it. */
  hero: ImageSourcePropType;
  /** A branch for the top-right corner of a page title (transparent PNG). */
  corner: ImageSourcePropType;
  /** A small pine-cone cluster for the bottom-right corner of a feature card (transparent PNG). */
  cluster: ImageSourcePropType;
  /** A wide landscape photograph for the Theory page. */
  banner: ImageSourcePropType;
}

const images: Record<ThemeId, SeasonalImages> = {
  evergreen: {
    hero: require('../../assets/images/themes/evergreen-hero.jpg'),
    corner: require('../../assets/images/themes/evergreen-corner.png'),
    cluster: require('../../assets/images/themes/evergreen-cluster.png'),
    banner: require('../../assets/images/themes/evergreen-banner.jpg'),
  },
  midnight: {
    hero: require('../../assets/images/themes/midnight-hero.jpg'),
    corner: require('../../assets/images/themes/midnight-corner.png'),
    cluster: require('../../assets/images/themes/midnight-cluster.png'),
    banner: require('../../assets/images/themes/midnight-banner.jpg'),
  },
};

/** The active theme's decorative images. Read at render time. */
export function seasonalImages(): SeasonalImages {
  return images[getThemeId()];
}
