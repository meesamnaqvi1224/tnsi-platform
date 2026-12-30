export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  sm: 4,
  md: 8,
  lg: 16,
  xl: 22,
  /** Buttons: always fully rounded, whatever their height. */
  pill: 999,
} as const;

/**
 * Named tiers for Home's image-led cards, so their heights read as one
 * deliberate editorial scale rather than each component inventing its own
 * number. Ordered to match Home's own visual hierarchy - the hero is the
 * loudest moment on the screen, "feature" is the single personalised
 * practice (For This Moment), "statement" is the closing full-width
 * photo, "secondary" is Continue (real, but one step down from the
 * personalised pick), and "tertiary" covers the smaller supporting grids
 * (Quick Practice, Explore). Intentionally NOT one flat number - forcing
 * every image to the same height would flatten the hierarchy the mockup
 * establishes.
 */
export const imageHeight = {
  hero: 400,
  feature: 280,
  statement: 260,
  secondary: 220,
  tertiary: 170,
} as const;

/**
 * Extra touch area for inline text links ("My Journey →", "View History"), which are drawn about
 * 20 dp tall. Grows the tappable area to roughly 48 dp without changing how the link looks.
 */
/**
 * A real minimum height for inline text links. `hitSlop` alone is not enough on Android: a touch
 * outside the Pressable's own bounds is not delivered when the parent row is no taller than the
 * link, so an ~18 dp link there stayed ~18 dp tall. Spread this into the link's style so the
 * Pressable itself is 48 dp tall; the text is centred, so it looks unchanged.
 */
export const linkTouchTarget = { minHeight: 48, justifyContent: 'center' } as const;

export const linkHitSlop = { top: 14, bottom: 14, left: 8, right: 8 } as const;
