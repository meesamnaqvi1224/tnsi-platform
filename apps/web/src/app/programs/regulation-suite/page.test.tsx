import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { APP_SALES_DEFAULTS, type AppSalesContent } from '@/content/app-sales-page';

/**
 * The TNSI app sales page (/programs/regulation-suite): both page states, and the wording the
 * owner said must stay exactly as written. Header, footer, JSON-LD and the Sanity loader are
 * stubbed - their own behaviour is tested elsewhere.
 */

let content: AppSalesContent = APP_SALES_DEFAULTS;
const jsonLdCalls: unknown[] = [];

vi.mock('@/components/layout/site-header', () => ({ SiteHeader: () => null }));
vi.mock('@/components/layout/site-footer', () => ({ SiteFooter: () => null }));
vi.mock('@/components/seo/json-ld', () => ({
  JsonLd: ({ data }: { data: unknown }) => {
    jsonLdCalls.push(data);
    return null;
  },
}));
vi.mock('@/content/cms/loaders', () => ({ getAppSalesContent: async () => content }));

const { default: Page, generateMetadata } = await import('./page');

async function render(query: { state?: string } = {}) {
  const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve(query) }));
  const text = html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');
  return { html, text };
}

const withState = (pageState: 'waitlist' | 'trial'): AppSalesContent => ({
  ...APP_SALES_DEFAULTS,
  settings: { ...APP_SALES_DEFAULTS.settings, pageState },
});

const savedEnv = process.env.VERCEL_ENV;
afterEach(() => {
  content = APP_SALES_DEFAULTS;
  jsonLdCalls.length = 0;
  if (savedEnv === undefined) delete process.env.VERCEL_ENV;
  else process.env.VERCEL_ENV = savedEnv;
});

describe('TNSI app sales page — waitlist state', () => {
  it('shows the email sign-up, and neither trial buttons nor store badges', async () => {
    const { html, text } = await render();
    expect(html).toContain('type="email"');
    expect(text).toContain('Join the launch list');
    expect(text).toContain('Opening on the web 1 January 2027');
    expect(text).not.toContain('Start your 30-day free trial');
    expect(text).not.toContain('App Store');
    expect(text).not.toContain('Google Play');
    expect(html).not.toContain('/sign-up?redirect_url');
  });

  it('shows no mock-up bar, no Review notes and no unapproved founder quote', async () => {
    const { text } = await render();
    expect(text).not.toContain('MOCK-UP');
    expect(text).not.toContain('Review notes');
    expect(text).not.toContain('I built this app');
    expect(text).not.toContain('Draft · for Caroline');
    // The three figures still show.
    expect(text).toContain('25+');
    expect(text).toContain('years of clinical observation');
  });
});

describe('TNSI app sales page — trial state', () => {
  it('shows the trial buttons that go through sign-up to /app/welcome, with no email form', async () => {
    content = withState('trial');
    const { html, text } = await render();
    expect(text).toContain('Start your 30-day free trial');
    expect(text).toContain('Full access for 30 days · No card needed · Cancel anytime');
    expect(text).toContain('Use it on the web now. iPhone and Android apps coming soon.');
    expect(html).toContain('href="/sign-up?redirect_url=%2Fapp%2Fwelcome"');
    expect(html).not.toContain('type="email"');
    expect(text).not.toContain('Join the list and we’ll tell you');
  });

  it('lets a preview deployment look at the other state with ?state=, but production ignores it', async () => {
    content = withState('waitlist');
    process.env.VERCEL_ENV = 'preview';
    expect((await render({ state: 'trial' })).text).toContain('Start your 30-day free trial');
    process.env.VERCEL_ENV = 'production';
    const prod = await render({ state: 'trial' });
    expect(prod.text).not.toContain('Start your 30-day free trial');
    expect(prod.html).toContain('type="email"');
  });
});

describe('TNSI app sales page — no promise the web launch cannot keep', () => {
  it.each(['waitlist', 'trial'] as const)(
    '%s: the phone apps are only ever "coming soon"',
    async (state) => {
      content = withState(state);
      const { text } = await render();
      expect(text).toContain('iPhone and Android apps coming soon');
      expect(text).not.toContain('iPhone, Android and web');
      expect(text).not.toContain('App Store');
      expect(text).not.toContain('Google Play');
      // PowerDrops are in the phone app only.
      expect(text).toContain('Coming with the iPhone and Android apps.');
    },
  );
});

describe('TNSI app sales page — wording that must stay exactly as written', () => {
  it('keeps the prices, the saving, the trial terms and the small print', async () => {
    const { text } = await render();
    expect(text).toContain('£5.99 / month');
    expect(text).toContain('£59.99 / year');
    expect(text).toContain('Save £11.89 a year compared with monthly');
    expect(text).toContain('30 days free');
    expect(text).toContain(
      'Full access No card needed Once per person No charge if you don’t subscribe',
    );
    expect(text).toContain(
      'After your 30-day trial, choose a plan to keep full access. If you don’t subscribe, your account returns to the free version with no charge. You can cancel at any time and keep access until the end of the period you’ve paid for. Payments are not refunded.',
    );
  });

  it('keeps the clinical-treatment statement, on the page and in the FAQ', async () => {
    const { text } = await render();
    const statement =
      'It is not a replacement for clinical treatment, crisis intervention or specialist mental health care.';
    expect(text).toContain(statement);
    expect(text).toContain(
      'No. The app offers education and practice. It is not a replacement for clinical treatment, crisis intervention or specialist mental health care. If you are in crisis, please contact your local emergency services.',
    );
  });
});

describe('TNSI app sales page — metadata and structured data', () => {
  it('uses the page title and description from the content, with the canonical address', async () => {
    const metadata = await generateMetadata();
    expect(metadata.description).toBe(APP_SALES_DEFAULTS.seo.description);
    expect(metadata.alternates?.canonical).toContain('/programs/regulation-suite');
  });

  it('adds the app, its prices and the FAQ as structured data', async () => {
    await render();
    const all = (jsonLdCalls[0] as Record<string, unknown>[]).map((item) => item['@type']);
    expect(all).toEqual(['WebPage', 'BreadcrumbList', 'SoftwareApplication', 'FAQPage']);
  });
});
