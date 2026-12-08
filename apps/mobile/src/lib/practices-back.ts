/**
 * "Back" for the Practices section means one step back to where the member came from.
 *
 * Practices is a hidden tab (it has no tab-bar button): a member only ever lands in it from another
 * section - Home, My Progress, a check-in suggestion. Its own stack keeps whatever the member last had
 * open there, so the library can sit underneath the screen they were just sent to, and the plain stack
 * back would drop them into it instead of returning them to Home.
 *
 * So the screen a visit starts on is remembered (the first screen on top after the tab was last left). Back from that screen leaves Practices for the section the member came from; back from any
 * screen opened after it goes one step back inside Practices, as normal. Plain module state: it is only
 * ever read by the Practices layout and the screens under it.
 */
type Leave = () => void;

const state: {
  away: boolean;
  entryIndex: number | null;
  currentIndex: number | null;
  leave: Leave | null;
} = {
  away: true,
  entryIndex: null,
  currentIndex: null,
  leave: null,
};

/** The Practices tab lost focus: the next screen to take focus starts a new visit. */
export function markPracticesAway(): void {
  state.away = true;
}

/**
 * The Practices stack now has `index` as its top screen (its position, so a screen that replaces
 * another in place - a redirect - still counts as the visit's first). The first position seen after the
 * tab was away is where the visit started.
 */
export function markPracticesStackAt(index: number): void {
  state.currentIndex = index;
  if (state.away) {
    state.entryIndex = index;
    state.away = false;
  }
}

/** Registered by the Practices layout: how to leave for the section the member came from. */
export function registerPracticesLeave(leave: Leave | null): void {
  state.leave = leave;
}

/** True while the screen in front is where this visit to Practices started. */
export function isAtPracticesEntry(): boolean {
  return (
    state.currentIndex !== null && state.currentIndex === state.entryIndex && state.leave !== null
  );
}

/** Leave Practices for the section the member came from. */
export function leavePractices(): void {
  state.leave?.();
}

/**
 * One step back; with nothing to go back to, Home.
 */
export function stepBack(router: {
  canGoBack: () => boolean;
  back: () => void;
  replace: (href: '/') => void;
}): void {
  if (isAtPracticesEntry()) {
    leavePractices();
    return;
  }
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
