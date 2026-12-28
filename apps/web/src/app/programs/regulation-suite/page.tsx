import type { Metadata } from 'next';
import { AppSalesPage } from '@/components/app-sales/app-sales-page';
import { JsonLd } from '@/components/seo/json-ld';
import { getAppSalesContent } from '@/content/cms/loaders';
import { createAppSalesJsonLd } from '@/lib/app-sales-structured-data';
import { APP_SALES_PATH, effectivePageState } from '@/lib/app-sales-state';
import { createBreadcrumbJsonLd, createPageMetadata, createWebPageJsonLd } from '@/lib/seo';

/**
 * The TNSI app sales page. Rebuilt from the owner's mock-up (Dec 2026); the text lives in Sanity
 * (`appSalesPage`, with approved defaults in content/app-sales-page.ts). `/app` redirects here.
 *
 * Two states, set in Sanity: "waitlist" (email sign-up, until launch) and "trial" (free-trial
 * buttons, from 1 January 2027; the phone apps are "coming soon" until the stores list them). On a preview deployment `?state=trial` or
 * `?state=waitlist` shows either one without touching the setting; production ignores it.
 */
export async function generateMetadata(): Promise<Metadata> {
  const content = await getAppSalesContent();
  return createPageMetadata({
    title: content.seo.title,
    description: content.seo.description,
    path: APP_SALES_PATH,
  });
}

interface PageProps {
  searchParams: Promise<{ state?: string | string[] }>;
}

export default async function RegulationSuitePage({ searchParams }: PageProps) {
  const content = await getAppSalesContent();
  const state = effectivePageState(
    content.settings.pageState,
    (await searchParams).state,
    process.env.VERCEL_ENV,
  );

  const jsonLd = [
    createWebPageJsonLd({
      title: content.seo.title,
      description: content.seo.description,
      path: APP_SALES_PATH,
    }),
    createBreadcrumbJsonLd([
      { name: 'Home', path: '/' },
      { name: 'Our Pathways', path: '/programs' },
      { name: 'The TNSI App', path: APP_SALES_PATH },
    ]),
    ...createAppSalesJsonLd(content, state),
  ];

  return (
    <>
      <JsonLd data={jsonLd} />
      <AppSalesPage content={content} state={state} />
    </>
  );
}
