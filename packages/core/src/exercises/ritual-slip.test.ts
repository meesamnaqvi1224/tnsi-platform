import { describe, expect, it } from 'vitest';
import {
  addStroke,
  clearSignature,
  isSignature,
  newSlip,
  parseSlip,
  signaturePath,
  slipIn,
  slipKeys,
  slipToKeep,
  slipToShow,
} from './ritual-slip';

const line = (n: number) => Array.from({ length: n }, (_, i) => ({ x: i % 300, y: i % 85 }));
const keys = slipKeys('slip');

describe('a signature', () => {
  it('is kept as short text that draws the same lines again', () => {
    const one = addStroke('', [
      { x: 10, y: 20 },
      { x: 40, y: 60 },
    ]);
    const two = addStroke(one, [{ x: 100, y: 30 }]);
    expect(isSignature(two)).toBe(true);
    expect(signaturePath(two)).toMatch(/^M10 20C.*40 60M100 30l0\.1 0$/);
  });

  it('stays small however long they draw', () => {
    let signature = '';
    for (let i = 0; i < 80; i++) signature = addStroke(signature, line(200));
    expect(signature.length).toBeLessThan(1200);
    expect(isSignature(signature)).toBe(true);
  });

  it('refuses anything else read back from the device', () => {
    expect(isSignature('<svg>')).toBe(false);
    expect(parseSlip({ words: 'rest', sign: '"/>', name: 7 }, 400)).toEqual({
      words: 'rest',
      sign: '',
      name: '',
    });
    expect(parseSlip({ words: ' ' }, 400)).toBeNull();
    expect(parseSlip('rest', 400)).toBeNull();
  });
});

describe('the slip that is kept', () => {
  const before = { words: 'rest', sign: '', name: 'Sam' };

  it('is the newest one', () => {
    expect(slipToKeep({ [keys.words]: ' say no ' }, 'slip', before)?.words).toBe('say no');
  });

  it('stays when a new one is opened and left empty, and goes when they empty it', () => {
    const opened = newSlip({ [keys.words]: 'rest', [keys.name]: 'Sam' }, 'slip');
    expect(slipToKeep(opened, 'slip', before)).toEqual(before);
    expect(slipToKeep({ [keys.words]: '' }, 'slip', before)).toBeNull();
  });

  it('keeps the words when the signature is cleared', () => {
    const cleared = clearSignature({ [keys.words]: 'rest', [keys.name]: 'Sam' }, 'slip');
    expect(slipIn(cleared, 'slip')).toEqual({ words: 'rest', sign: '', name: '' });
  });

  it('is shown on the look-back only when there is none from this visit', () => {
    const last = { [keys.last]: JSON.stringify(before) };
    expect(slipToShow(last, 'slip', true)).toEqual(before);
    expect(slipToShow(last, 'slip', false).words).toBe('');
    expect(slipToShow({ ...last, [keys.words]: 'new' }, 'slip', true).words).toBe('new');
    expect(slipToShow({ [keys.last]: '{oops' }, 'slip', true).words).toBe('');
  });
});
