import type { Metadata } from 'next';
import NextLink from 'next/link';
import { SiteFooter } from '@/components/layout/site-footer';
import { SiteHeader } from '@/components/layout/site-header';
import { StartTrial } from '@/components/app-sales/start-trial';
import { getAppSalesContent } from '@/content/cms/loaders';
import { isMembershipOpen } from '@/lib/membership';
import { createPageMetadata } from '@/lib/seo';
import s from '@/components/app-sales/app-sales.module.css';

/**
 * /app/welcome - where someone lands after creating an account from the sales page. It needs an
 * account (the site's middleware protects it), and is the one place the free trial is started
 * from the sales page's buttons. Until membership is deliberately opened (the same switch as
 * checkout), it says trials open on launch day and offers nothing to press.
 */
export const metadata: Metadata = createPageMetadata({
  title: 'Welcome to the TNSI app',
  path: '/app/welcome',
  noIndex: true,
});

export default async function AppWelcomePage() {
  const content = await getAppSalesContent();
  const c = content.companions;
  const open = isMembershipOpen();

  return (
    <>
      <SiteHeader />
      <main id="main-content" className={s.page}>
        <section className={`${s.section} ${s.dk} ${s.single}`} aria-labelledby="welcome-h1">
          <div className={s.wrap}>
            <div className={s.singleInner}>
              <p className={s.eyebrow}>{content.hero.eyebrow}</p>
              <h1 id="welcome-h1">{c.welcomeHeading}</h1>
              <p className={s.lead} style={{ marginTop: '1.25rem' }}>
                {c.welcomeBody}
              </p>
              {open ? (
                <StartTrial
                  buttonLabel={c.welcomeStartButton}
                  startedMessage={c.welcomeStartedMessage}
                  nextLabel={c.welcomeNextButton}
                  nextHref="/dashboard"
                />
              ) : (
                <>
                  <p className={s.status} role="status">
                    {c.welcomeNotOpenMessage}
                  </p>
                  <div className={s.ctas}>
                    <NextLink className={`${s.btn} ${s.btnGhost}`} href="/dashboard">
                      {c.welcomeNextButton}
                    </NextLink>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
