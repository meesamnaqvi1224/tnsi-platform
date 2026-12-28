import { defineField, defineType } from 'sanity';

/**
 * Every line of text on the TNSI app sales page (/programs/regulation-suite, also
 * reached at /app) and its two companion pages (/app/welcome, /app/start) - one
 * singleton document (fixed id `appSalesPage`), so the copy can be edited without a
 * developer.
 *
 * Every field is optional on purpose: the site falls back field by field to the
 * approved copy in apps/web/src/content/app-sales-page.ts, so an empty field never
 * blanks part of the page. Wrap words in **double asterisks** to make them bold
 * (used where the approved copy has bold words).
 *
 * PRICES, TRIAL TERMS AND THE "NOT A REPLACEMENT FOR CLINICAL TREATMENT" WORDING are
 * approved wording. Change them only on the owner's say-so: they are repeated in
 * several places and in the page's structured data for Google.
 */

const text = (name: string, title: string, description?: string) =>
  defineField({ name, title, type: 'string', description });

const longText = (name: string, title: string, description?: string) =>
  defineField({ name, title, type: 'text', rows: 3, description });

const lines = (name: string, title: string, description?: string) =>
  defineField({ name, title, type: 'array', of: [{ type: 'string' }], description });

const group = (name: string, title: string, fields: ReturnType<typeof defineField>[]) =>
  defineField({
    name,
    title,
    type: 'object',
    group: name,
    options: { collapsible: false },
    fields,
  });

const titledItems = (
  name: string,
  title: string,
  itemFields: ReturnType<typeof defineField>[],
  description?: string,
) =>
  defineField({
    name,
    title,
    type: 'array',
    description,
    of: [
      {
        type: 'object',
        fields: itemFields,
        preview: { select: { title: itemFields[0]?.name ?? 'title' } },
      },
    ],
  });

const plan = (name: string, title: string) =>
  defineField({
    name,
    title,
    type: 'object',
    fields: [
      text('label', 'Label', 'e.g. Monthly'),
      defineField({
        name: 'amount',
        title: 'Price (pounds)',
        type: 'number',
        description: 'Numbers only, e.g. 5.99. Also used in the page’s structured data.',
        validation: (r) => r.min(0),
      }),
      text('per', 'Per', 'e.g. / month'),
      text('save', 'Saving line', 'Leave empty for none.'),
      text('badge', 'Badge', 'e.g. Best value. Leave empty for none.'),
      lines('features', 'Features'),
    ],
  });

export const APP_SALES_PAGE_ID = 'appSalesPage';

export const appSalesPage = defineType({
  name: 'appSalesPage',
  title: 'TNSI app sales page — content',
  type: 'document',
  groups: [
    { name: 'settings', title: 'Page state', default: true },
    { name: 'hero', title: 'Top of page' },
    { name: 'recognition', title: 'Does this sound like you?' },
    { name: 'how', title: 'How it works' },
    { name: 'states', title: 'Find what you need' },
    { name: 'inside', title: 'Inside the app' },
    { name: 'foundation', title: 'Foundation' },
    { name: 'fit', title: 'Who it is for' },
    { name: 'plans', title: 'Plans' },
    { name: 'faq', title: 'Questions' },
    { name: 'final', title: 'Closing' },
    { name: 'companions', title: 'Welcome and ad pages' },
    { name: 'seo', title: 'Search' },
  ],
  fields: [
    group('settings', 'Page state', [
      defineField({
        name: 'pageState',
        title: 'Page state',
        type: 'string',
        description:
          'Waitlist: email sign-up form (before launch). Trial: free-trial buttons (from 1 January 2027). Takes effect on the live site within a few minutes.',
        options: {
          list: [
            { title: 'Waitlist (email sign-up)', value: 'waitlist' },
            { title: 'Trial (free-trial buttons)', value: 'trial' },
          ],
          layout: 'radio',
        },
        initialValue: 'waitlist',
      }),
      text('launchDate', 'Launch date (text)', 'Shown as written, e.g. 1 January 2027.'),
    ]),
    group('hero', 'Top of page', [
      text('eyebrow', 'Eyebrow'),
      text('heading', 'Heading'),
      longText('lead', 'Introduction'),
      text('emailLabel', 'Email field — accessible label'),
      text('emailPlaceholder', 'Email field — placeholder'),
      text('joinButton', 'Waitlist button'),
      text('joiningButton', 'Waitlist button while sending'),
      text('waitlistNote', 'Waitlist note under the form'),
      text('trialPrimary', 'Trial button'),
      text('trialSecondary', 'Second button (see how it works)'),
      text('trialNote', 'Trial note'),
      text('trialAppsNote', 'Trial note — where the app can be used'),
      text('thankYouHeading', 'Thank-you heading'),
      text('thankYouBody', 'Thank-you message', 'Shown in place of the form after sign-up.'),
      text('errorMessage', 'Sign-up problem message'),
      text('invalidEmailMessage', 'Invalid email message'),
    ]),
    group('recognition', 'Does this sound like you?', [
      text('eyebrow', 'Eyebrow'),
      text('heading', 'Heading'),
      lines('items', 'Recognition lines'),
      longText('reframe', 'Closing paragraph'),
    ]),
    group('how', 'How it works', [
      text('eyebrow', 'Eyebrow'),
      text('heading', 'Heading'),
      titledItems('steps', 'Steps', [
        text('title', 'Title'),
        longText('body', 'Text', 'Use **double asterisks** for bold.'),
      ]),
    ]),
    group('states', 'Find what you need', [
      text('heading', 'Heading'),
      titledItems('cards', 'Cards', [
        text('title', 'Title'),
        text('body', 'Text'),
        defineField({
          name: 'icon',
          title: 'Icon',
          type: 'string',
          options: { list: ['wave', 'bars', 'down', 'rings', 'growth'] },
        }),
      ]),
    ]),
    group('inside', 'Inside the app', [
      text('eyebrow', 'Eyebrow'),
      text('heading', 'Heading'),
      titledItems('features', 'Features', [
        text('title', 'Title'),
        longText('body', 'Text'),
        text('label', 'Large label on the tile', 'Only used on the plain tiles, e.g. Today.'),
      ]),
    ]),
    group('foundation', 'Foundation', [
      text('heading', 'Heading'),
      lines('paragraphs', 'Paragraphs'),
      lines('conditions', 'The five conditions', 'In order. Keep the ™ marks.'),
      text('conditionsLabel', 'Conditions label'),
      titledItems('stats', 'Figures', [text('value', 'Figure'), text('label', 'Label')]),
      defineField({
        name: 'founderQuote',
        title: 'Founder quote',
        type: 'object',
        description:
          'Leave the quote empty to show the figures only. Only add a quote once the founder has written or approved it.',
        fields: [text('quote', 'Quote'), text('by', 'Attribution')],
      }),
    ]),
    group('fit', 'Who it is for', [
      text('eyebrow', 'Eyebrow'),
      text('heading', 'Heading'),
      text('goodTitle', 'Good fit — title'),
      lines('goodItems', 'Good fit — lines'),
      text('notTitle', 'What it isn’t — title'),
      lines(
        'notItems',
        'What it isn’t — lines',
        'Approved wording: change only on the owner’s say-so.',
      ),
    ]),
    group('plans', 'Plans', [
      text('eyebrow', 'Eyebrow'),
      text('heading', 'Heading'),
      text('trialTitle', 'Trial bar — title'),
      lines('trialPoints', 'Trial bar — points'),
      plan('monthly', 'Monthly plan'),
      plan('annual', 'Annual plan'),
      text('trialCta', 'Plan button — trial'),
      text('waitlistCta', 'Plan button — waitlist'),
      longText('fineprint', 'Small print', 'Approved wording: change only on the owner’s say-so.'),
    ]),
    group('faq', 'Questions', [
      text('eyebrow', 'Eyebrow'),
      text('heading', 'Heading'),
      titledItems('items', 'Questions', [
        text('question', 'Question'),
        longText('answer', 'Answer'),
      ]),
    ]),
    group('final', 'Closing', [
      text('eyebrow', 'Eyebrow'),
      text('heading', 'Heading'),
      longText('waitlistLead', 'Waitlist text'),
      longText('trialLead', 'Trial text'),
      text('trialButton', 'Trial button'),
      text('callButton', 'Discovery call button'),
    ]),
    group('companions', 'Welcome and ad pages', [
      text('welcomeHeading', '/app/welcome — heading'),
      longText('welcomeBody', '/app/welcome — text'),
      text('welcomeStartButton', '/app/welcome — start trial button'),
      text('welcomeStartedMessage', '/app/welcome — trial started message'),
      text('welcomeNotOpenMessage', '/app/welcome — before launch message'),
      text('welcomeNextButton', '/app/welcome — next button'),
      text('startHeading', '/app/start — heading'),
      longText('startLead', '/app/start — text'),
      lines('startPoints', '/app/start — three short points'),
      text('startTrialButton', '/app/start — button (trial state)'),
      text('startWaitlistButton', '/app/start — button (waitlist state)'),
      text('startNote', '/app/start — note under the button'),
    ]),
    group('seo', 'Search', [
      text('title', 'Page title', 'Under 60 characters.'),
      longText('description', 'Description', 'Under 160 characters.'),
      text('startTitle', '/app/start page title'),
    ]),
  ],
  preview: { prepare: () => ({ title: 'TNSI app sales page — content' }) },
});
