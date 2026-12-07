import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** The app's screens are React Native, which these plain-Node tests cannot render, so this holds the decision in source. */
const header = readFileSync(new URL('./WelcomeHeader.tsx', import.meta.url), 'utf8');
const tabs = readFileSync(new URL('../../../app/(tabs)/_layout.tsx', import.meta.url), 'utf8');

describe('profile picture placement', () => {
  it('Home carries no profile button or picture; Profile is reached from the tab bar', () => {
    expect(header).not.toMatch(
      /person-outline|accessibilityLabel="Profile"|router\.push\('\/profile'\)/,
    );
  });

  it('the Profile tab icon shows the member photo only when they have set one', () => {
    expect(tabs).toContain('user?.hasImage && user.imageUrl');
    expect(tabs).toContain('tabBarIcon: ProfileTabIcon');
  });
});
