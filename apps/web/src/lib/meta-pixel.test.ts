import { describe, expect, it, vi } from 'vitest';
import { createMetaPixel, type FbqWindow } from './meta-pixel';
import { parseMetaPixelId } from './meta-pixel-config';

function setup(pixelId: string | null = '1234567890123') {
  const win: FbqWindow = {};
  const loadScript = vi.fn();
  return {
    win,
    loadScript,
    pixel: createMetaPixel({ pixelId: pixelId ?? undefined, win, loadScript }),
  };
}
const calls = (win: FbqWindow) => (win.fbq?.queue ?? []) as unknown[][];

describe('Meta pixel', () => {
  it('loads nothing until started', () => {
    const { win, loadScript, pixel } = setup();
    pixel.track('Lead');
    expect(win.fbq).toBeUndefined();
    expect(loadScript).not.toHaveBeenCalled();
  });

  it('with no pixel ID configured, never starts', () => {
    const { win, loadScript, pixel } = setup(null);
    pixel.start();
    expect(win.fbq).toBeUndefined();
    expect(loadScript).not.toHaveBeenCalled();
  });

  it('starts once: consent, init, one script, one page view', () => {
    const { win, loadScript, pixel } = setup();
    pixel.start();
    pixel.start();
    expect(loadScript).toHaveBeenCalledTimes(1);
    expect(loadScript).toHaveBeenCalledWith('https://connect.facebook.net/en_US/fbevents.js');
    expect(calls(win)).toEqual([
      ['consent', 'grant'],
      ['init', '1234567890123'],
      ['track', 'PageView'],
    ]);
  });

  it('sends events only while running, and revokes consent on stop', () => {
    const { win, pixel } = setup();
    pixel.start();
    pixel.track('Lead', { content_name: 'hero' });
    pixel.stop();
    pixel.track('StartTrial');
    expect(calls(win)).toContainEqual(['track', 'Lead', { content_name: 'hero' }]);
    expect(calls(win)).toContainEqual(['consent', 'revoke']);
    expect(calls(win).filter((c) => c[1] === 'StartTrial')).toHaveLength(0);
  });

  it('does not load the script a second time after a withdrawal and a new accept', () => {
    const { loadScript, pixel } = setup();
    pixel.start();
    pixel.stop();
    pixel.start();
    expect(loadScript).toHaveBeenCalledTimes(1);
  });
});

describe('parseMetaPixelId', () => {
  it('accepts a numeric ID and rejects anything else', () => {
    expect(parseMetaPixelId(' 1234567890123 ')).toBe('1234567890123');
    expect(parseMetaPixelId('abc')).toBeUndefined();
    expect(parseMetaPixelId('123')).toBeUndefined();
    expect(parseMetaPixelId(undefined)).toBeUndefined();
    expect(parseMetaPixelId('1234567890; alert(1)')).toBeUndefined();
  });
});
