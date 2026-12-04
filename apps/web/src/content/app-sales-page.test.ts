import { describe, expect, it } from 'vitest';
import {
  APP_SALES_DEFAULTS,
  formatPrice,
  mergeOverDefaults,
  resolveAppSalesContent,
  splitBold,
} from './app-sales-page';

describe('resolveAppSalesContent', () => {
  it('returns the approved defaults when Sanity has nothing', () => {
    expect(resolveAppSalesContent(null)).toEqual(APP_SALES_DEFAULTS);
    expect(resolveAppSalesContent(undefined)).toEqual(APP_SALES_DEFAULTS);
    expect(resolveAppSalesContent({})).toEqual(APP_SALES_DEFAULTS);
  });

  it('uses an edited field and keeps every other field', () => {
    const result = resolveAppSalesContent({ hero: { heading: 'A new heading', lead: '   ' } });
    expect(result.hero.heading).toBe('A new heading');
    expect(result.hero.lead).toBe(APP_SALES_DEFAULTS.hero.lead); // blank counts as empty
    expect(result.hero.eyebrow).toBe(APP_SALES_DEFAULTS.hero.eyebrow);
    expect(result.plans).toEqual(APP_SALES_DEFAULTS.plans);
  });

  it('replaces a list only when it has items, merging partly filled items over the default item', () => {
    expect(resolveAppSalesContent({ faq: { items: [] } }).faq.items).toEqual(
      APP_SALES_DEFAULTS.faq.items,
    );
    const result = resolveAppSalesContent({
      faq: { items: [{ _key: 'a', question: 'Only a question' }] },
    });
    expect(result.faq.items).toHaveLength(1);
    expect(result.faq.items[0]).toEqual({
      question: 'Only a question',
      answer: APP_SALES_DEFAULTS.faq.items[0]!.answer,
    });
  });

  it('ignores values of the wrong type and a page state it does not know', () => {
    const result = resolveAppSalesContent({
      hero: { heading: 42 },
      plans: { monthly: { amount: 'free' } },
      settings: { pageState: 'sold-out' },
    });
    expect(result.hero.heading).toBe(APP_SALES_DEFAULTS.hero.heading);
    expect(result.plans.monthly.amount).toBe(5.99);
    expect(result.settings.pageState).toBe('waitlist');
  });

  it('accepts the trial state', () => {
    expect(resolveAppSalesContent({ settings: { pageState: 'trial' } }).settings.pageState).toBe(
      'trial',
    );
  });
});

describe('approved defaults', () => {
  it('carries the approved prices and saving', () => {
    expect(formatPrice(APP_SALES_DEFAULTS.plans.monthly.amount)).toBe('£5.99');
    expect(formatPrice(APP_SALES_DEFAULTS.plans.annual.amount)).toBe('£59.99');
    expect(APP_SALES_DEFAULTS.plans.annual.save).toBe('Save £11.89 a year compared with monthly');
    // 12 × 5.99 − 59.99 = 11.89: the saving line is arithmetically true.
    expect(+(12 * 5.99 - 59.99).toFixed(2)).toBe(11.89);
  });

  it('ships no founder quote until one is approved', () => {
    expect(APP_SALES_DEFAULTS.foundation.founderQuote.quote).toBe('');
  });
});

describe('mergeOverDefaults / splitBold', () => {
  it('keeps defaults of unknown shapes', () => {
    expect(mergeOverDefaults(true, 'x')).toBe(true);
  });

  it('splits bold markers into runs and never produces HTML', () => {
    expect(splitBold('**Help me settle** when you need to come down')).toEqual([
      { text: 'Help me settle', bold: true },
      { text: ' when you need to come down', bold: false },
    ]);
    expect(splitBold('<b>x</b>')).toEqual([{ text: '<b>x</b>', bold: false }]);
  });
});
