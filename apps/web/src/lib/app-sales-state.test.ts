import { describe, expect, it } from 'vitest';
import { effectivePageState, SIGN_UP_TO_WELCOME_HREF } from './app-sales-state';
import { parseAuthRedirect } from './auth-redirect';

describe('effectivePageState', () => {
  it('uses the Sanity setting when there is no query', () => {
    expect(effectivePageState('waitlist', undefined, 'preview')).toBe('waitlist');
    expect(effectivePageState('trial', undefined, undefined)).toBe('trial');
  });

  it('lets a preview or local run override the state with ?state=', () => {
    expect(effectivePageState('waitlist', 'trial', 'preview')).toBe('trial');
    expect(effectivePageState('trial', 'waitlist', undefined)).toBe('waitlist');
  });

  it('never lets the query change the state on production', () => {
    expect(effectivePageState('waitlist', 'trial', 'production')).toBe('waitlist');
    expect(effectivePageState('trial', 'waitlist', 'production')).toBe('trial');
  });

  it('ignores a query value that is not a state', () => {
    expect(effectivePageState('waitlist', 'anything', 'preview')).toBe('waitlist');
    expect(effectivePageState('waitlist', ['trial', 'x'], 'preview')).toBe('waitlist');
  });
});

describe('sign-up to /app/welcome', () => {
  it('is an allowed sign-up destination, and only that exact path', () => {
    expect(parseAuthRedirect('/app/welcome')).toBe('/app/welcome');
    expect(parseAuthRedirect('/app/welcome?x=1')).toBeUndefined();
    expect(parseAuthRedirect('/app/welcome/')).toBeUndefined();
    expect(parseAuthRedirect('/app')).toBeUndefined();
    expect(SIGN_UP_TO_WELCOME_HREF).toBe('/sign-up?redirect_url=%2Fapp%2Fwelcome');
  });
});
