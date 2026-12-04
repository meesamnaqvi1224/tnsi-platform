import type { AppSalesContent, PageState } from '@/content/app-sales-page';
import { SiteFooter } from '@/components/layout/site-footer';
import { SiteHeader } from '@/components/layout/site-header';
import {
  Faq,
  FinalCta,
  Foundation,
  ForNotFor,
  Hero,
  HowItWorks,
  InsideTheApp,
  Plans,
  Recognition,
  States,
} from './app-sales-sections';
import s from './app-sales.module.css';

/** The whole TNSI app sales page, in the mock-up's order. Rendered by /programs/regulation-suite. */
export function AppSalesPage({ content, state }: { content: AppSalesContent; state: PageState }) {
  return (
    <>
      <SiteHeader />
      <main id="main-content" className={s.page}>
        <Hero content={content} state={state} />
        <Recognition content={content} state={state} />
        <HowItWorks content={content} state={state} />
        <States content={content} state={state} />
        <InsideTheApp content={content} state={state} />
        <Foundation content={content} state={state} />
        <ForNotFor content={content} state={state} />
        <Plans content={content} state={state} />
        <Faq content={content} state={state} />
        <FinalCta content={content} state={state} />
      </main>
      <SiteFooter />
    </>
  );
}
