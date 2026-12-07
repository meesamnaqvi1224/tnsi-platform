import Image from 'next/image';
import NextLink from 'next/link';
import { formatPrice, type AppSalesContent, type PageState } from '@/content/app-sales-page';
import { SIGN_UP_TO_WELCOME_HREF } from '@/lib/app-sales-state';
import { AppleGlyph, CardGlyph, CrossIcon, PlayGlyph, TickIcon } from './icons';
import { Rich } from './rich';
import { WaitlistForm, type WaitlistFormProps } from './waitlist-form';
import s from './app-sales.module.css';

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');

export function waitlistLabels(content: AppSalesContent): WaitlistFormProps['labels'] {
  return {
    emailLabel: content.hero.emailLabel,
    emailPlaceholder: content.hero.emailPlaceholder,
    button: content.hero.joinButton,
    busyButton: content.hero.joiningButton,
    thankYouHeading: content.hero.thankYouHeading,
    thankYouBody: content.hero.thankYouBody,
    errorMessage: content.hero.errorMessage,
    invalidEmailMessage: content.hero.invalidEmailMessage,
  };
}

interface SectionProps {
  content: AppSalesContent;
  state: PageState;
}

/**
 * Real app screenshots (captured from the iOS app with no personal data in frame). The notch is
 * decorative; the images carry the alt text.
 */
const HERO_SCREENS = [
  {
    src: '/images/app/app-home-blur.jpg',
    alt: 'The TNSI app home screen with the daily check-in, asking how you are feeling right now.',
    className: s.p1,
  },
  {
    src: '/images/app/app-card-1.jpg',
    alt: 'A somatic practice card in the TNSI app: The Ground and Press Drop, with a woman standing at a kitchen counter.',
    className: s.p2,
  },
] as const;

/**
 * Pictures for the "Inside the app" tiles, by tile position. Somatic cards, Guided meditation,
 * Today's Practice and My Reflections use practice-card artwork; PowerDrops uses the app screen.
 * `position` keeps faces in frame when the portrait art is cropped to the tile.
 */
const TILE_IMAGES: Record<
  number,
  { src: string; alt: string; w: number; h: number; position: string }
> = {
  0: {
    src: '/images/app/somatic-card-1.jpg',
    alt: 'A somatic practice card, The Ground and Press Drop: a woman standing at a kitchen counter, hands resting on the surface.',
    w: 558,
    h: 1037,
    position: '50% 12%',
  },
  1: {
    src: '/images/app/tile-powerdrops.jpg',
    alt: 'The PowerDrops list in the TNSI app, showing The Exhale Drop with a woman seated, one hand on her chest and one on her belly.',
    w: 636,
    h: 398,
    position: '50% 50%',
  },
  2: {
    src: '/images/app/tile-guided.jpg',
    alt: 'A woman sitting upright on a wooden chair in a sunlit room, eyes softly closed, hands resting on her thighs.',
    w: 640,
    h: 1147,
    position: '50% 22%',
  },
  3: {
    src: '/images/app/tile-today.jpg',
    alt: 'A woman sitting on a wooden bench by the front door at the end of the day, eyes softly closed, hands on her knees.',
    w: 640,
    h: 1147,
    position: '50% 25%',
  },
  4: {
    src: '/images/app/tile-reflections.jpg',
    alt: 'A woman seated on a wooden chair with a closed notebook on her knee, eyes lowered and thoughtful.',
    w: 640,
    h: 1147,
    position: '50% 50%',
  },
};

function PhoneScreens() {
  return (
    <div className={s.phones}>
      {HERO_SCREENS.map((screen) => (
        <div className={cx(s.phone, screen.className)} key={screen.src}>
          <div className={s.notch} aria-hidden />
          <div className={s.scr}>
            <Image
              src={screen.src}
              alt={screen.alt}
              width={722}
              height={1376}
              sizes="248px"
              priority
              className={s.shot}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function Hero({ content, state }: SectionProps) {
  const { hero } = content;
  return (
    <section className={cx(s.section, s.dk, s.hero)} aria-labelledby="app-h1">
      <div className={cx(s.wrap, s.heroGrid)}>
        <div>
          <p className={s.eyebrow}>{hero.eyebrow}</p>
          <h1 id="app-h1">{hero.heading}</h1>
          <p className={s.lead}>{hero.lead}</p>
          {state === 'waitlist' ? (
            <>
              <WaitlistForm
                id="join"
                location="hero"
                source="sales_page"
                labels={waitlistLabels(content)}
                thanksHeadingAs="h2"
              />
              <p className={s.note}>{hero.waitlistNote}</p>
            </>
          ) : (
            <>
              <div className={s.ctas}>
                <NextLink className={cx(s.btn, s.btnPrimary)} href={SIGN_UP_TO_WELCOME_HREF}>
                  {hero.trialPrimary}
                </NextLink>
                <a className={cx(s.btn, s.btnGhost)} href="#how">
                  {hero.trialSecondary}
                </a>
              </div>
              <p className={s.note}>{hero.trialNote}</p>
              <StoreBadges />
            </>
          )}
        </div>
        <PhoneScreens />
      </div>
    </section>
  );
}

/**
 * Stand-ins for the official badges. Apple's and Google's artwork and links are added once the
 * store listings are live (they are not links yet, on purpose).
 */
function StoreBadges() {
  return (
    <div className={s.stores} aria-label="Download">
      <span className={s.store}>
        <AppleGlyph />
        <span>
          Download on the<b>App Store</b>
        </span>
      </span>
      <span className={s.store}>
        <PlayGlyph />
        <span>
          Get it on<b>Google Play</b>
        </span>
      </span>
    </div>
  );
}

export function Recognition({ content }: SectionProps) {
  const { recognition } = content;
  return (
    <section className={cx(s.section, s.lt)} aria-labelledby="recog-h">
      <div className={cx(s.wrap, s.split)}>
        <div>
          <p className={s.eyebrow}>{recognition.eyebrow}</p>
          <div className={s.vline} />
        </div>
        <div>
          <h2 className={s.hDisplay} id="recog-h">
            {recognition.heading}
          </h2>
          <ul className={s.recog}>
            {recognition.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className={cx(s.lead, s.reframe)}>{recognition.reframe}</p>
        </div>
      </div>
    </section>
  );
}

export function HowItWorks({ content }: SectionProps) {
  const { how } = content;
  return (
    <section className={cx(s.section, s.lt)} id="how" aria-labelledby="how-h">
      <div className={s.wrap}>
        <p className={s.eyebrow}>{how.eyebrow}</p>
        <h2 className={cx(s.hDisplay, s.mt1)} id="how-h">
          {how.heading}
        </h2>
        <ol className={s.steps}>
          {how.steps.map((step, index) => (
            <li className={s.step} key={step.title}>
              <span className={s.stepN}>{String(index + 1).padStart(2, '0')}</span>
              <h3>{step.title}</h3>
              <p>
                <Rich text={step.body} />
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function States({ content }: SectionProps) {
  const { states } = content;
  return (
    <section className={cx(s.section, s.dk)} aria-labelledby="states-h">
      <div className={s.wrap}>
        <div className={s.headRow}>
          <div>
            <div className={s.tick} />
            <h2 className={s.hDisplay} id="states-h">
              {states.heading}
            </h2>
          </div>
          <div className={s.headRule} />
        </div>
        <ul className={s.cards}>
          {states.cards.map((card) => (
            <li className={s.card} key={card.title}>
              <span className={s.ico}>
                <CardGlyph icon={card.icon} />
              </span>
              <div>
                <h3>{card.title}</h3>
                <p>{card.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** How each tile in "Inside the app" looks, by position: a photo slot, a dark label, a wave, then two sand labels. */
const TILE_VISUALS = ['photo', 'slate', 'wave', 'label', 'label'] as const;
const WIDE_TILES = new Set([0, 1]);

export function InsideTheApp({ content }: SectionProps) {
  const { inside } = content;
  return (
    <section className={cx(s.section, s.lt)} aria-labelledby="inside-h">
      <div className={s.wrap}>
        <p className={s.eyebrow}>{inside.eyebrow}</p>
        <h2 className={cx(s.hDisplay, s.mt1)} id="inside-h" style={{ maxWidth: '20ch' }}>
          {inside.heading}
        </h2>
        <ul className={s.feat}>
          {inside.features.map((feature, index) => {
            const visual = TILE_VISUALS[index] ?? 'label';
            const image = TILE_IMAGES[index];
            return (
              <li className={cx(s.f, WIDE_TILES.has(index) && s.fWide)} key={feature.title}>
                <div
                  className={cx(
                    s.ph,
                    image ? s.phPhoto : undefined,
                    !image && visual === 'slate' && s.phSlate,
                    !image && (visual === 'wave' || visual === 'label') && s.phSand,
                  )}
                  aria-hidden={image ? undefined : true}
                >
                  {image ? (
                    <Image
                      src={image.src}
                      alt={image.alt}
                      width={image.w}
                      height={image.h}
                      sizes="(min-width: 768px) 50vw, 100vw"
                      className={s.tileImg}
                      style={{ objectPosition: image.position }}
                    />
                  ) : null}
                  {!image && visual === 'slate' ? (
                    <span className={s.bigNum} style={{ color: 'var(--gold)' }}>
                      {feature.label}
                    </span>
                  ) : null}
                  {!image && visual === 'wave' ? (
                    <svg
                      className={s.wave}
                      viewBox="0 0 200 40"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    >
                      <path d="M0 20 Q12 4 25 20 T50 20 T75 20 T100 20 T125 20 T150 20 T175 20 T200 20" />
                    </svg>
                  ) : null}
                  {!image && visual === 'label' ? (
                    <span className={s.bigNum}>{feature.label}</span>
                  ) : null}
                </div>
                <div className={s.fBody}>
                  <h3>{feature.title}</h3>
                  <p>{feature.body}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export function Foundation({ content }: SectionProps) {
  const { foundation } = content;
  const hasQuote = foundation.founderQuote.quote.trim().length > 0;
  return (
    <section className={cx(s.section, s.dk)} aria-labelledby="found-h">
      <div className={cx(s.wrap, s.found)}>
        <div>
          <div className={s.tick} />
          <h2 className={s.hDisplay} id="found-h">
            {foundation.heading}
          </h2>
          {foundation.paragraphs.map((paragraph, index) => (
            <p
              className={s.lead}
              style={{ marginTop: index === 0 ? '1.5rem' : '1rem' }}
              key={paragraph}
            >
              {paragraph}
            </p>
          ))}
          <ul className={s.conds} aria-label={foundation.conditionsLabel}>
            {foundation.conditions.map((condition) => (
              <li key={condition}>{condition}</li>
            ))}
          </ul>
          <p className={s.eyebrow} style={{ marginTop: '0.9rem' }}>
            {foundation.conditionsLabel}
          </p>
        </div>
        <div className={s.quote}>
          {hasQuote ? (
            <figure>
              <blockquote>
                <p className={s.q}>“{foundation.founderQuote.quote}”</p>
              </blockquote>
              <figcaption className={s.by}>{foundation.founderQuote.by}</figcaption>
            </figure>
          ) : null}
          <ul
            className={cx(s.statRow, hasQuote ? undefined : undefined)}
            style={hasQuote ? undefined : { marginTop: 0, borderTop: 0, paddingTop: 0 }}
          >
            {foundation.stats.map((stat) => (
              <li key={stat.label}>
                <b>{stat.value}</b>
                <span>{stat.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function ForNotFor({ content }: SectionProps) {
  const { fit } = content;
  return (
    <section className={cx(s.section, s.lt)} aria-labelledby="for-h">
      <div className={s.wrap}>
        <p className={s.eyebrow}>{fit.eyebrow}</p>
        <h2 className={cx(s.hDisplay, s.mt1)} id="for-h">
          {fit.heading}
        </h2>
        <div className={s.fornot}>
          <div className={s.box}>
            <h3>{fit.goodTitle}</h3>
            <ul>
              {fit.goodItems.map((item) => (
                <li key={item}>
                  <TickIcon />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className={cx(s.box, s.boxNot)}>
            <h3>{fit.notTitle}</h3>
            <ul>
              {fit.notItems.map((item) => (
                <li key={item}>
                  <CrossIcon />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

function PlanCard({
  plan,
  best,
  state,
  content,
}: {
  plan: AppSalesContent['plans']['monthly'];
  best?: boolean;
  state: PageState;
  content: AppSalesContent;
}) {
  const buttonClass = cx(s.btn, best ? s.btnPrimary : s.btnGhost, s.btnFull);
  return (
    <div className={cx(s.plan, best && s.planBest)}>
      {plan.badge ? <span className={s.badge}>{plan.badge}</span> : null}
      <p className={s.eyebrow}>{plan.label}</p>
      <p className={s.price}>
        {formatPrice(plan.amount)} <small>{plan.per}</small>
      </p>
      <p className={s.save}>{plan.save}</p>
      <ul>
        {plan.features.map((feature) => (
          <li key={feature}>{feature}</li>
        ))}
      </ul>
      {state === 'trial' ? (
        <NextLink className={buttonClass} href={SIGN_UP_TO_WELCOME_HREF}>
          {content.plans.trialCta}
        </NextLink>
      ) : (
        <a className={buttonClass} href="#join">
          {content.plans.waitlistCta}
        </a>
      )}
    </div>
  );
}

export function Plans({ content, state }: SectionProps) {
  const { plans } = content;
  return (
    <section className={cx(s.section, s.lt)} id="plans" aria-labelledby="plans-h">
      <div className={s.wrap}>
        <p className={s.eyebrow}>{plans.eyebrow}</p>
        <h2 className={cx(s.hDisplay, s.mt1)} id="plans-h">
          {plans.heading}
        </h2>
        <div className={s.trialbar}>
          <b>{plans.trialTitle}</b>
          <ul>
            {plans.trialPoints.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>
        <div className={s.plans}>
          <PlanCard plan={plans.monthly} state={state} content={content} />
          <PlanCard plan={plans.annual} best state={state} content={content} />
        </div>
        <p className={s.fine}>{plans.fineprint}</p>
      </div>
    </section>
  );
}

export function Faq({ content }: SectionProps) {
  const { faq } = content;
  return (
    <section className={cx(s.section, s.lt)} aria-labelledby="faq-h">
      <div className={s.wrap}>
        <p className={s.eyebrow}>{faq.eyebrow}</p>
        <h2 className={cx(s.hDisplay, s.mt1)} id="faq-h">
          {faq.heading}
        </h2>
        <div className={s.faq}>
          {faq.items.map((item, index) => (
            <details key={item.question} open={index === 0}>
              <summary className={s.faqSummary}>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FinalCta({ content, state }: SectionProps) {
  const { final } = content;
  return (
    <section className={cx(s.section, s.dk, s.final)} aria-labelledby="final-h">
      <div className={cx(s.wrap, s.finalGrid)}>
        <div>
          <p className={s.eyebrow}>{final.eyebrow}</p>
          <h2 className={cx(s.hDisplay, s.mt1)} id="final-h">
            {final.heading}
          </h2>
        </div>
        <div>
          {state === 'waitlist' ? (
            <>
              <p className={s.lead}>{final.waitlistLead}</p>
              <WaitlistForm
                location="final"
                source="sales_page"
                className={cx(s.wlForm, s.finalForm)}
                labels={waitlistLabels(content)}
                thanksHeadingAs="h3"
              />
            </>
          ) : (
            <>
              <p className={s.lead}>{final.trialLead}</p>
              <div className={s.ctas}>
                <NextLink className={cx(s.btn, s.btnPrimary)} href={SIGN_UP_TO_WELCOME_HREF}>
                  {final.trialButton}
                </NextLink>
                <NextLink className={cx(s.btn, s.btnGhost)} href="/book-a-call">
                  {final.callButton}
                </NextLink>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
