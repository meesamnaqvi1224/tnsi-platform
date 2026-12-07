import type { Metadata } from 'next';
import NextLink from 'next/link';
import { SiteFooter } from '@/components/layout/site-footer';
import { SiteHeader } from '@/components/layout/site-header';
import { WaitlistForm } from '@/components/app-sales/waitlist-form';
import { waitlistLabels } from '@/components/app-sales/app-sales-sections';
import { JsonLd } from '@/components/seo/json-ld';
import { getAppSalesContent } from '@/content/cms/loaders';
import { APP_START_PATH, SIGN_UP_TO_WELCOME_HREF, effectivePageState } from '@/lib/app-sales-state';
import { createPageMetadata, createWebPageJsonLd } from '@/lib/seo';
import s from '@/components/app-sales/app-sales.module.css';

/**
 * /app/start - the short version of the sales page for ads: one headline, three points and ONE
 * button (the launch-list form before launch, the free-trial sign-up after). Kept out of search
 * results: it is a landing page for paid traffic, and the full page is the one to rank.
 */
export async function generateMetadata(): Promise<Metadata> {
  const content = await getAppSalesContent();
  return createPageMetadata({
    title: content.seo.startTitle,
    description: content.seo.description,
    path: APP_START_PATH,
    noIndex: true,
  });
}

interface PageProps {
  searchParams: Promise<{ state?: string | string[] }>;
}

export default async function AppStartPage({ searchParams }: PageProps) {
  const content = await getAppSalesContent();
  const state = effectivePageState(
    content.settings.pageState,
    (await searchParams).state,
    process.env.VERCEL_ENV,
  );
  const c = content.companions;

  return (
    <>
      <JsonLd
        data={createWebPageJsonLd({
          title: content.seo.startTitle,
          description: content.seo.description,
          path: APP_START_PATH,
        })}
      />
      <SiteHeader />
      <main id="main-content" className={s.page}>
        <section className={`${s.section} ${s.dk} ${s.single}`} aria-labelledby="start-h1">
          <div className={s.wrap}>
            <div className={s.singleInner}>
              <p className={s.eyebrow}>{content.hero.eyebrow}</p>
              <h1 id="start-h1">{c.startHeading}</h1>
              <p className={s.lead} style={{ marginTop: '1.25rem' }}>
                {c.startLead}
              </p>
              <ul className={s.points}>
                {c.startPoints.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
              {state === 'waitlist' ? (
                <WaitlistForm
                  id="join"
                  location="ad_landing"
                  source="ad_landing"
                  labels={{ ...waitlistLabels(content), button: c.startWaitlistButton }}
                  thanksHeadingAs="h2"
                />
              ) : (
                <div className={s.ctas}>
                  <NextLink className={`${s.btn} ${s.btnPrimary}`} href={SIGN_UP_TO_WELCOME_HREF}>
                    {c.startTrialButton}
                  </NextLink>
                </div>
              )}
              <p className={s.note}>
                {state === 'waitlist' ? content.hero.waitlistNote : content.hero.trialNote}
              </p>
              <p className={s.note}>{c.startNote}</p>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
