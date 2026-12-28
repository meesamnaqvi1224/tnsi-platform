/**
 * Copy for the TNSI app sales page (/programs/regulation-suite, also at /app) and its
 * companions /app/welcome and /app/start.
 *
 * The text is editable in Sanity (the `appSalesPage` singleton). These defaults are the
 * approved copy from the owner's mock-up (tnsi-app-sales-page-mockup.html, Dec 2026) and
 * are used field by field wherever Sanity has nothing - so an unconfigured or unreachable
 * Sanity still renders a complete page, and an emptied field never blanks a section.
 *
 * Prices, trial terms and the "not a replacement for clinical treatment" wording are kept
 * exactly as approved. `**word**` marks bold words (see `splitBold`).
 */

export type PageState = 'waitlist' | 'trial';

export interface PlanContent {
  label: string;
  /** Pounds, e.g. 5.99. Single source for the displayed price and the structured data. */
  amount: number;
  per: string;
  save: string;
  badge: string;
  features: string[];
}

export interface AppSalesContent {
  settings: {
    pageState: PageState;
    launchDate: string;
  };
  hero: {
    eyebrow: string;
    heading: string;
    lead: string;
    emailLabel: string;
    emailPlaceholder: string;
    joinButton: string;
    joiningButton: string;
    waitlistNote: string;
    trialPrimary: string;
    trialSecondary: string;
    trialNote: string;
    /** Trial state: where the app can be used now. Replaces store badges until the listings are live. */
    trialAppsNote: string;
    thankYouHeading: string;
    thankYouBody: string;
    errorMessage: string;
    invalidEmailMessage: string;
  };
  recognition: { eyebrow: string; heading: string; items: string[]; reframe: string };
  how: { eyebrow: string; heading: string; steps: { title: string; body: string }[] };
  states: {
    heading: string;
    cards: { title: string; body: string; icon: 'wave' | 'bars' | 'down' | 'rings' | 'growth' }[];
  };
  inside: {
    eyebrow: string;
    heading: string;
    features: { title: string; body: string; label: string }[];
  };
  foundation: {
    heading: string;
    paragraphs: string[];
    conditions: string[];
    conditionsLabel: string;
    stats: { value: string; label: string }[];
    founderQuote: { quote: string; by: string };
  };
  fit: {
    eyebrow: string;
    heading: string;
    goodTitle: string;
    goodItems: string[];
    notTitle: string;
    notItems: string[];
  };
  plans: {
    eyebrow: string;
    heading: string;
    trialTitle: string;
    trialPoints: string[];
    monthly: PlanContent;
    annual: PlanContent;
    trialCta: string;
    waitlistCta: string;
    fineprint: string;
  };
  faq: { eyebrow: string; heading: string; items: { question: string; answer: string }[] };
  final: {
    eyebrow: string;
    heading: string;
    waitlistLead: string;
    trialLead: string;
    trialButton: string;
    callButton: string;
  };
  companions: {
    welcomeHeading: string;
    welcomeBody: string;
    welcomeStartButton: string;
    welcomeStartedMessage: string;
    welcomeNotOpenMessage: string;
    welcomeNextButton: string;
    startHeading: string;
    startLead: string;
    startPoints: string[];
    startTrialButton: string;
    startWaitlistButton: string;
    startNote: string;
  };
  seo: { title: string; description: string; startTitle: string };
}

export const APP_SALES_DEFAULTS: AppSalesContent = {
  settings: {
    pageState: 'waitlist',
    launchDate: '1 January 2027',
  },
  hero: {
    eyebrow: 'The TNSI App · For individuals',
    heading: 'Nervous-system support, in the moments you need it.',
    lead: 'Check in with how you’re arriving, choose whether you need to settle or to grow, and get a practice matched to you — in a few minutes, wherever you are. Built on Human Expansion Theory™ and over 25 years of clinical observation.',
    emailLabel: 'Email address',
    emailPlaceholder: 'Your email address',
    joinButton: 'Join the launch list',
    joiningButton: 'Joining…',
    waitlistNote:
      'Opening on the web 1 January 2027 · iPhone and Android apps coming soon · We’ll email you once, on launch day.',
    trialPrimary: 'Start your 30-day free trial',
    trialSecondary: 'See how it works',
    trialNote: 'Full access for 30 days · No card needed · Cancel anytime',
    trialAppsNote: 'Use it on the web now. iPhone and Android apps coming soon.',
    thankYouHeading: 'You’re on the list.',
    thankYouBody: 'Thank you. We’ll email you once, on launch day.',
    errorMessage: 'We couldn’t add you just now. Please try again in a moment.',
    invalidEmailMessage: 'Please enter a valid email address.',
  },
  recognition: {
    eyebrow: 'Does this sound like you?',
    heading: 'Functioning well on the outside. Running on high alert underneath.',
    items: [
      'You can’t switch off, even when the work is done.',
      'Rest feels uncomfortable — or like something you have to earn.',
      'You understand your patterns, and still find yourself repeating them.',
      'Pressure shows up in your body before your mind catches up.',
      'You’re always “on” — for work, for family, for everyone.',
      'Calm feels unfamiliar, rather than safe.',
    ],
    reframe:
      'None of this means something is wrong with you. Often these are the very strategies that helped you succeed. The TNSI app helps you work with them a few minutes at a time, so your capacity can grow — without success costing your nervous system.',
  },
  how: {
    eyebrow: 'How it works',
    heading: 'Three steps. A few minutes.',
    steps: [
      {
        title: 'Check in',
        body: 'Notice how you’re arriving and how much capacity you have today. Not sure? That’s an answer too.',
      },
      {
        title: 'Choose your direction',
        body: '**Help me settle** when you need to come down from pressure. **Help me grow** when you have room to build capacity.',
      },
      {
        title: 'Practise and reflect',
        body: 'The app suggests a practice matched to your check-in — from a brief, body-based practice to a longer one. Reflect afterwards and notice what changes over time.',
      },
    ],
  },
  states: {
    heading: 'Find what you need, fast',
    cards: [
      { title: 'Calm My System', body: 'When everything feels too much, too fast.', icon: 'wave' },
      {
        title: 'Feel Grounded',
        body: 'When you feel scattered or far from your body.',
        icon: 'bars',
      },
      {
        title: 'Release Pressure',
        body: 'When tension has built up and needs somewhere to go.',
        icon: 'down',
      },
      {
        title: 'Reconnect With Myself',
        body: 'When you’ve been running on autopilot.',
        icon: 'rings',
      },
      {
        title: 'Build Capacity',
        body: 'When you have room to stretch, steadily.',
        icon: 'growth',
      },
    ],
  },
  inside: {
    eyebrow: 'Inside the app',
    heading: 'A growing library of practices, matched to the moment.',
    features: [
      {
        title: 'Somatic practice cards',
        body: 'Step-by-step, body-based practices with clear guidance on what to notice — illustrated so you can follow along.',
        label: '',
      },
      {
        title: 'PowerDrops',
        body: 'Brief interventions designed for moments of pressure or overwhelm — between meetings, before a difficult conversation, at the end of a long day. Coming with the iPhone and Android apps.',
        label: 'PowerDrops',
      },
      {
        title: 'Guided meditation & visualisation',
        body: 'Longer audio practices for when you have more time. Pick up where you left off.',
        label: '',
      },
      {
        title: 'Today’s Practice',
        body: 'One suggested practice each day, so you never start from a blank page.',
        label: 'Today',
      },
      {
        title: 'My Reflections',
        body: 'Note what you noticed after each practice, and see your patterns more clearly over time.',
        label: '✎',
      },
    ],
  },
  foundation: {
    heading: 'More than a wellness app.',
    paragraphs: [
      'Every practice is grounded in Human Expansion Theory™ — the Institute’s framework for understanding how people move from protection towards greater capacity and participation in life. It draws on polyvagal theory, attachment science, somatic practice and neuroscience.',
      'You don’t need to learn the theory first. The app turns it into something you can use in the moment.',
    ],
    conditions: ['Safety™', 'Capacity™', 'Availability™', 'Expansion™', 'Participation™'],
    conditionsLabel: 'The Five Developmental Conditions™',
    stats: [
      { value: '25+', label: 'years of clinical observation' },
      { value: '5', label: 'developmental conditions' },
      { value: '1', label: 'coherent framework' },
    ],
    // Deliberately empty: the mock-up's quote is a draft for the founder to write or approve.
    // Until she does, the box shows the figures only.
    founderQuote: { quote: '', by: 'Caroline Reed, Founder, The Nervous System Institute' },
  },
  fit: {
    eyebrow: 'Is it right for you?',
    heading: 'Who the app is for',
    goodTitle: 'A good fit if you',
    goodItems: [
      'Are high-achieving and find it hard to switch off, rest or slow down',
      'Lead, carry responsibility or work under sustained pressure',
      'Want practical support in the moment, not more theory',
      'Want to build nervous-system awareness over time',
      'Want an accessible first step before a more structured programme such as the Life Beyond Trauma Method™',
    ],
    notTitle: 'What it isn’t',
    notItems: [
      'It is not a replacement for clinical treatment, crisis intervention or specialist mental health care.',
      'It does not diagnose you or tell you what is “wrong”.',
      'It isn’t a quick fix. Capacity builds gradually, with practice.',
      'If you are in crisis or at risk, please contact your local emergency services.',
    ],
  },
  plans: {
    eyebrow: 'Plans',
    heading: 'Start free. Stay if it helps.',
    trialTitle: '30 days free',
    trialPoints: [
      'Full access',
      'No card needed',
      'Once per person',
      'No charge if you don’t subscribe',
    ],
    monthly: {
      label: 'Monthly',
      amount: 5.99,
      per: '/ month',
      save: '',
      badge: '',
      features: [
        'The full practice library',
        'Check-in and matched suggestions',
        'Today’s Practice and My Reflections',
        'On the web, with iPhone and Android apps coming soon',
      ],
    },
    annual: {
      label: 'Annual',
      amount: 59.99,
      per: '/ year',
      save: 'Save £11.89 a year compared with monthly',
      badge: 'Best value',
      features: [
        'Everything in Monthly',
        'One payment a year',
        'Full access, all year',
        'On the web, with iPhone and Android apps coming soon',
      ],
    },
    trialCta: 'Start free trial',
    waitlistCta: 'Join the launch list',
    fineprint:
      'After your 30-day trial, choose a plan to keep full access. If you don’t subscribe, your account returns to the free version with no charge. You can cancel at any time and keep access until the end of the period you’ve paid for. Payments are not refunded.',
  },
  faq: {
    eyebrow: 'Questions',
    heading: 'Frequently asked questions',
    items: [
      {
        question: 'What is the TNSI app?',
        answer:
          'The TNSI app is The Nervous System Institute’s digital practice space. It helps you notice what’s happening in your nervous system and find an appropriate response in the moment — from brief, body-based practices to longer guided meditation and visualisation.',
      },
      {
        question: 'Do I need to understand nervous-system science first?',
        answer:
          'No. The app is designed so you can use it without working through complex theory first. If you’d like to go deeper, the Institute’s articles and programmes explain the thinking behind it.',
      },
      {
        question: 'How does the free trial work?',
        answer:
          'Create an account, then press “Start my 30-day free trial”. You get 30 days of full access from that moment, once per person, and you don’t need a payment card to start. If you don’t subscribe by the end of the trial, your account returns to the free version and you won’t be charged.',
      },
      {
        question: 'Can I cancel at any time?',
        answer:
          'Yes. You keep access until the end of the period you’ve paid for. Payments are not refunded.',
      },
      {
        question: 'Is this therapy?',
        answer:
          'No. The app offers education and practice. It is not a replacement for clinical treatment, crisis intervention or specialist mental health care. If you are in crisis, please contact your local emergency services.',
      },
      {
        question: 'Which devices can I use it on?',
        answer:
          'From 1 January 2027 you can use it on the web, in the browser on your phone, tablet or computer. iPhone and Android apps are coming soon, and you’ll use the same account.',
      },
      {
        question: 'How is it different from the Life Beyond Trauma Method™?',
        answer:
          'The app is ongoing, everyday support you can use in a few minutes. The Life Beyond Trauma Method™ is the Institute’s structured programme for people who want deeper, guided work. Many people start with the app.',
      },
    ],
  },
  final: {
    eyebrow: 'The TNSI App',
    heading: 'Success shouldn’t cost your nervous system.',
    waitlistLead:
      'Opening on the web on 1 January 2027, with iPhone and Android apps coming soon. Join the list and we’ll tell you the day it opens.',
    trialLead: 'Try everything free for 30 days. No card needed.',
    trialButton: 'Start your free trial',
    callButton: 'Book a Discovery Call',
  },
  companions: {
    welcomeHeading: 'Welcome to the TNSI app.',
    welcomeBody:
      'Your account is ready. Start your 30-day free trial for full access — no card needed, no charge if you don’t subscribe.',
    welcomeStartButton: 'Start my 30-day free trial',
    welcomeStartedMessage: 'Your free trial has started. Thank you — enjoy the full app.',
    welcomeNotOpenMessage:
      'Free trials open on launch day, 1 January 2027. Your account is ready and we’ll be here when it opens.',
    welcomeNextButton: 'Go to my dashboard',
    startHeading: 'Nervous-system support, in a few minutes.',
    startLead:
      'Check in, choose whether you need to settle or to grow, and get a practice matched to you.',
    startPoints: [
      '30 days free, full access',
      'No card needed',
      'On the web, with iPhone and Android apps coming soon',
    ],
    startTrialButton: 'Start your 30-day free trial',
    startWaitlistButton: 'Join the launch list',
    startNote:
      'Not a replacement for clinical treatment, crisis intervention or specialist mental health care.',
  },
  seo: {
    title: 'The TNSI App — nervous-system support in a few minutes',
    description:
      'Check in, choose to settle or grow, and get a practice matched to you. 30 days free, then £5.99 a month or £59.99 a year. Built on Human Expansion Theory™.',
    startTitle: 'The TNSI App — start free',
  },
};

type Json = Record<string, unknown>;

function isPlainObject(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Field-by-field merge of what Sanity returned over the defaults. A string counts only when
 * it has non-blank text; an array replaces the default only when it has items (its items are
 * merged over the default item at the same position, so a half-filled item keeps its other
 * fields); numbers must be finite. Anything of the wrong type is ignored, never trusted.
 */
export function mergeOverDefaults<T>(defaults: T, input: unknown): T {
  if (typeof defaults === 'string') {
    return (typeof input === 'string' && input.trim() ? input : defaults) as T;
  }
  if (typeof defaults === 'number') {
    return (typeof input === 'number' && Number.isFinite(input) ? input : defaults) as T;
  }
  if (Array.isArray(defaults)) {
    if (!Array.isArray(input) || input.length === 0) return defaults;
    const template = defaults[0];
    return input.map((item, index) => {
      const base = defaults[index] ?? template;
      if (typeof base === 'string') return typeof item === 'string' && item.trim() ? item : base;
      return mergeOverDefaults(base, item);
    }) as unknown as T;
  }
  if (isPlainObject(defaults)) {
    const source = isPlainObject(input) ? input : {};
    const out: Json = {};
    for (const key of Object.keys(defaults)) {
      out[key] = mergeOverDefaults((defaults as Json)[key], source[key]);
    }
    return out as T;
  }
  return defaults;
}

export type AppSalesContentInput =
  Partial<Record<keyof AppSalesContent, unknown>> | null | undefined;

export function resolveAppSalesContent(input: AppSalesContentInput): AppSalesContent {
  const merged = mergeOverDefaults(APP_SALES_DEFAULTS, input);
  // A page state outside the two known values must never reach the page.
  if (merged.settings.pageState !== 'waitlist' && merged.settings.pageState !== 'trial') {
    merged.settings.pageState = APP_SALES_DEFAULTS.settings.pageState;
  }
  return merged;
}

/** Splits `**bold**` markers into runs, for rendering without injecting HTML. */
export function splitBold(value: string): { text: string; bold: boolean }[] {
  return value
    .split(/\*\*(.+?)\*\*/g)
    .map((text, index) => ({ text, bold: index % 2 === 1 }))
    .filter((run) => run.text.length > 0);
}

/** The price as shown on the page: £5.99, £59.99. */
export function formatPrice(amount: number): string {
  return `£${amount.toFixed(2)}`;
}
