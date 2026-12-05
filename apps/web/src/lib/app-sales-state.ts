import type { PageState } from '@/content/app-sales-page';

/** Where the sales page lives, and the other app pages that hang off it. */
export const APP_SALES_PATH = '/programs/regulation-suite';
export const APP_SHORT_PATH = '/app';
export const APP_WELCOME_PATH = '/app/welcome';
export const APP_START_PATH = '/app/start';

/** The day the app, and so the free trial, opens. ISO date for structured data; the page shows the Sanity text. */
export const APP_LAUNCH_DATE_ISO = '2026-12-15';

/**
 * The page state a visitor sees: the Sanity setting, except that on a preview deployment a
 * `?state=waitlist|trial` query lets the team look at either state without editing the live
 * setting. On production the query is ignored - the setting alone decides.
 */
export function effectivePageState(
  cmsState: PageState,
  queryValue: string | string[] | undefined,
  vercelEnv: string | undefined,
): PageState {
  if (vercelEnv === 'production') return cmsState;
  return queryValue === 'trial' || queryValue === 'waitlist' ? queryValue : cmsState;
}

/** Account creation, then the welcome page where the trial is started. */
export const SIGN_UP_TO_WELCOME_HREF = `/sign-up?redirect_url=${encodeURIComponent(APP_WELCOME_PATH)}`;
