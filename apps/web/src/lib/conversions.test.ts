import { beforeEach, describe, expect, it, vi } from 'vitest';

const trackEvent = vi.fn();
const metaTrack = vi.fn();
vi.mock('@/lib/analytics', () => ({ trackEvent: (...a: unknown[]) => trackEvent(...a) }));
vi.mock('@/lib/meta-pixel', () => ({ getMetaPixel: () => ({ track: metaTrack }) }));

const { trackConversion } = await import('./conversions');

beforeEach(() => {
  trackEvent.mockClear();
  metaTrack.mockClear();
});

describe('trackConversion', () => {
  it('reports a waitlist sign-up to Google Analytics and as a Meta Lead, with only the location', () => {
    trackConversion('waitlist_signup', 'hero');
    expect(trackEvent).toHaveBeenCalledWith('waitlist_signup', { source: 'hero' });
    expect(metaTrack).toHaveBeenCalledWith('Lead', { content_name: 'hero' });
  });

  it('reports a trial start to Google Analytics and as a Meta StartTrial', () => {
    trackConversion('trial_start', 'app_welcome');
    expect(trackEvent).toHaveBeenCalledWith('trial_start', { source: 'app_welcome' });
    expect(metaTrack).toHaveBeenCalledWith('StartTrial', { content_name: 'app_welcome' });
  });

  it('never lets a failing pixel break the page', () => {
    metaTrack.mockImplementationOnce(() => {
      throw new Error('blocked');
    });
    expect(() => trackConversion('trial_start', 'x')).not.toThrow();
  });
});
