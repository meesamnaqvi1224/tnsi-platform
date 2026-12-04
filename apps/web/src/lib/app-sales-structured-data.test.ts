import { describe, expect, it } from 'vitest';
import { APP_SALES_DEFAULTS } from '@/content/app-sales-page';
import { createAppSalesJsonLd } from './app-sales-structured-data';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = Record<string, any>;

describe('createAppSalesJsonLd', () => {
  const [software, faq] = createAppSalesJsonLd(APP_SALES_DEFAULTS, 'waitlist') as unknown as [
    Json,
    Json,
  ];

  it('describes the app', () => {
    expect(software['@type']).toBe('SoftwareApplication');
    expect(software.name).toBe('The TNSI App');
    expect(software.operatingSystem).toBe('iOS, Android, Web');
    expect(software.publisher.name).toBe('The Nervous System Institute');
    expect(software).not.toHaveProperty('aggregateRating');
    expect(software).not.toHaveProperty('review');
  });

  it('carries the free trial and both prices in pounds', () => {
    const offers = software.offers as Json[];
    expect(offers.map((o) => [o.name, o.price, o.priceCurrency])).toEqual([
      ['30 days free trial', '0', 'GBP'],
      ['Monthly plan', '5.99', 'GBP'],
      ['Annual plan', '59.99', 'GBP'],
    ]);
    expect(offers[0]!.eligibleDuration.value).toBe(30);
    expect(offers[1]!.priceSpecification.billingDuration).toBe('P1M');
    expect(offers[2]!.priceSpecification.billingDuration).toBe('P1Y');
    expect(offers.every((o) => o.availabilityStarts === '2026-12-15')).toBe(true);
  });

  it('is pre-order before launch and in stock in the trial state', () => {
    expect((software.offers as Json[])[1]!.availability).toBe('https://schema.org/PreOrder');
    const [live] = createAppSalesJsonLd(APP_SALES_DEFAULTS, 'trial') as unknown as [Json];
    expect((live.offers as Json[])[1]!.availability).toBe('https://schema.org/InStock');
  });

  it('lists every FAQ question with its answer, in plain text', () => {
    const questions = faq.mainEntity as Json[];
    expect(questions).toHaveLength(APP_SALES_DEFAULTS.faq.items.length);
    expect(questions[4]!.name).toBe('Is this therapy?');
    expect(questions[4]!.acceptedAnswer.text).toContain(
      'not a replacement for clinical treatment, crisis intervention or specialist mental health care',
    );
    expect(JSON.stringify(faq)).not.toContain('**');
  });

  it('follows edited content, so Google never reads a price the page does not show', () => {
    const edited = {
      ...APP_SALES_DEFAULTS,
      plans: {
        ...APP_SALES_DEFAULTS.plans,
        monthly: { ...APP_SALES_DEFAULTS.plans.monthly, amount: 6.49 },
      },
    };
    const [changed] = createAppSalesJsonLd(edited, 'waitlist') as unknown as [Json];
    expect((changed.offers as Json[])[1]!.price).toBe('6.49');
  });
});
