import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** React Native screens cannot be rendered in these plain-Node tests, so the navigation decision is held in source. */
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const button = read('./BackButton.tsx');
const tabs = read('../../app/(tabs)/_layout.tsx');
const practices = read('../../app/(tabs)/practices/_layout.tsx');

describe('Back goes one step back', () => {
  it('the back button returns to where the member was, and only falls back to Home when there is nothing to go back to', () => {
    expect(button).toContain('router.canGoBack() ? router.back() : router.replace');
    expect(button).not.toContain("router.push('/')");
  });

  it('the tab bar remembers the order sections were visited in', () => {
    expect(tabs).toContain('backBehavior="history"');
  });

  it('no header button jumps to a fixed place', () => {
    expect(practices).not.toContain("router.push('/practices')");
    expect(practices).not.toContain('BackToPracticesButton');
  });
});
