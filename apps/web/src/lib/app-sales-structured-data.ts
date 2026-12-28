import type { AppSalesContent, PageState } from '@/content/app-sales-page';
import { APP_LAUNCH_DATE_ISO, APP_SALES_PATH } from '@/lib/app-sales-state';
import { SITE_NAME, absoluteUrl, getSiteUrl } from '@/lib/seo';

/** Plain text of a copy line: the `**bold**` markers removed. */
function plain(value: string): string {
  return value.replace(/\*\*/g, '');
}

function priceString(amount: number): string {
  return amount.toFixed(2);
}

/**
 * Structured data for the TNSI app sales page, built from the SAME content the page shows, so
 * the prices and FAQ Google reads can never drift from what a visitor sees.
 *
 *  - SoftwareApplication: the app's name, what it is, platforms, publisher, and its offers -
 *    the free 30-day trial, the monthly price and the annual price (GBP). Before launch the
 *    offers are marked pre-order and available from the launch date; once the page state is
 *    "trial" they are in stock.
 *  - FAQPage: every question and answer on the page.
 *
 * No ratings or reviews are included: there are none to report, and none are invented.
 */
export function createAppSalesJsonLd(content: AppSalesContent, state: PageState) {
  const availability =
    state === 'trial' ? 'https://schema.org/InStock' : 'https://schema.org/PreOrder';
  const url = absoluteUrl(APP_SALES_PATH);

  const recurringOffer = (
    plan: AppSalesContent['plans']['monthly'],
    billingDuration: 'P1M' | 'P1Y',
  ) => ({
    '@type': 'Offer',
    name: `${plan.label} plan`,
    url,
    price: priceString(plan.amount),
    priceCurrency: 'GBP',
    availability,
    availabilityStarts: APP_LAUNCH_DATE_ISO,
    priceSpecification: {
      '@type': 'UnitPriceSpecification',
      price: priceString(plan.amount),
      priceCurrency: 'GBP',
      billingDuration,
    },
  });

  const software = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'The TNSI App',
    url,
    description: plain(content.seo.description),
    applicationCategory: 'HealthApplication',
    // Web only until the store listings are live; then add iOS and Android.
    operatingSystem: 'Web',
    inLanguage: 'en-GB',
    publisher: { '@type': 'EducationalOrganization', name: SITE_NAME, url: getSiteUrl() },
    offers: [
      {
        '@type': 'Offer',
        name: `${content.plans.trialTitle} trial`,
        url,
        price: '0',
        priceCurrency: 'GBP',
        availability,
        availabilityStarts: APP_LAUNCH_DATE_ISO,
        eligibleDuration: {
          '@type': 'QuantitativeValue',
          value: 30,
          unitCode: 'DAY',
        },
      },
      recurringOffer(content.plans.monthly, 'P1M'),
      recurringOffer(content.plans.annual, 'P1Y'),
    ],
  };

  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: content.faq.items.map((item) => ({
      '@type': 'Question',
      name: plain(item.question),
      acceptedAnswer: { '@type': 'Answer', text: plain(item.answer) },
    })),
  };

  return [software, faq];
}
