import { trackEvent } from '@/lib/analytics';
import { getMetaPixel } from '@/lib/meta-pixel';

/**
 * The two conversions the TNSI app sales page reports: someone joining the launch list, and
 * someone starting their free trial. Each is sent to Google Analytics (as a custom event) and
 * to the Meta pixel (as its standard `Lead` / `StartTrial` event).
 *
 * Both destinations are CONSENT-GATED and no-ops until the visitor has accepted analytics:
 * GA through the consent controller, Meta because its script is only loaded after that same
 * acceptance (and never while Global Privacy Control is on). No email address or other
 * personal detail is ever sent - only the event name and where on the site it happened.
 */
export type ConversionName = 'waitlist_signup' | 'trial_start';

const META_EVENT: Record<ConversionName, 'Lead' | 'StartTrial'> = {
  waitlist_signup: 'Lead',
  trial_start: 'StartTrial',
};

export function trackConversion(name: ConversionName, source: string): void {
  trackEvent(name, { source });
  try {
    getMetaPixel().track(META_EVENT[name], { content_name: source });
  } catch {
    // Analytics must never break the page that calls it.
  }
}
