/**
 * The size of the floating tab bar, and the room every tab screen leaves for it.
 *
 * The bar is drawn over the page, so the page scrolls behind it. Any screen under the tabs must
 * therefore end its content `TAB_BAR_SPACE` above the phone's own bottom inset, or its last button
 * would sit behind the bar. `ScreenContainer inTabs` does this; a screen that lays itself out adds it
 * as `paddingBottom` on its `SafeAreaView` (which adds the phone's inset on top).
 *
 * The room is kept even while the bar is hidden (a ritual), so the page underneath does not resize and
 * lose its scroll position.
 */
export const TAB_BAR_HEIGHT = 64;

/** Between the bar and the phone's bottom inset. */
export const TAB_BAR_GAP = 8;

export const TAB_BAR_SPACE = TAB_BAR_HEIGHT + TAB_BAR_GAP;

const SIDE_MARGIN = 16;
/** On a tablet or a phone on its side the bar stays a capsule in the middle instead of stretching. */
const MAX_WIDTH = 480;

/** The gap on each side of the bar for a window this wide. */
export function tabBarSideMargin(windowWidth: number): number {
  return Math.max(SIDE_MARGIN, Math.round((windowWidth - MAX_WIDTH) / 2));
}
