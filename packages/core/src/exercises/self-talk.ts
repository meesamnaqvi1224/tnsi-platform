/**
 * Self-Talk Scripts: words to say to yourself in a difficult moment, from Caroline's "Self-Talk
 * Scripts" document (Dec 2026). Every script has the same eight screens (Start, Arrive, Settle, The
 * words, How true it feels, Notice your body, Reflect, Finish), plus Pause and a shorter, body-first
 * version, so the fixed wording is here once and a script is only what differs: its words, its gentler
 * words and its question. The website and the app both draw it from this file.
 *
 * Wording Caroline has not given us yet is `null`, never invented: the screen leaves that line out, and
 * `missingSelfTalkWording` lists it so `content:check` can stop a script being published with a gap.
 *
 * Privacy: answers stay in memory. "Save to My scripts" writes to the member's own journal, only when
 * they choose it. "Finish for now" keeps their place on their device, without anything they wrote.
 */

export type SelfTalkStep = 'arrive' | 'settle' | 'words' | 'truth' | 'body' | 'reflect';
export const SELF_TALK_STEPS: readonly SelfTalkStep[] = [
  'arrive',
  'settle',
  'words',
  'truth',
  'body',
  'reflect',
];

export type SelfTalkLevel = 'very' | 'somewhat' | 'calm';

type Choice = { id: string; label: string; message: string | null };

/** The wording every script shares, exactly as on Caroline's screens. `null`: still to come from her. */
export const SELF_TALK_TEXT = {
  back: 'Back',
  pause: 'Pause',
  begin: 'Begin',
  next: 'Next',
  skip: 'Skip',
  stepOf: (n: number, total: number) => `Step ${n} of ${total}`,
  whenToUse: 'When to use it',
  private: 'Private to you. You can pause at any point.',
  outline: {
    arrive: { title: 'Arrive', hint: 'How activated you feel.' },
    settle: { title: 'Settle', hint: 'Your body goes first.' },
    truth: { title: 'How true it feels', hint: 'Any answer is fine.' },
    body: { title: 'Notice your body', hint: 'What changes, if anything.' },
    reflect: { title: 'Reflect', hint: 'One question, if you’d like.' },
  },
  arrive: {
    opener:
      'Take one deep breath in through your nose. Let it out slowly through your mouth, and feel your feet on the ground.',
    heading: 'How activated do you feel right now?',
    note: 'Very activated? You’ll get a shorter version that starts with your body.',
  },
  levels: [
    { id: 'very', label: 'Very' },
    { id: 'somewhat', label: 'Somewhat' },
    { id: 'calm', label: 'Calm' },
  ] as { id: SelfTalkLevel; label: string }[],
  settle: {
    heading: 'Let your body go first.',
    label: 'Choose your settling gesture',
    gestures: [
      { id: 'feet', label: 'Feet pressing down' },
      { id: 'hand', label: 'Hand on my chest' },
    ],
    cueLead: 'Move.',
    cue: 'Make your gesture and stay with it for three slow breaths out.',
    tooMuch: 'Too much? Stop here, with your eyes open.',
  },
  words: {
    title: 'The words',
    kindness: 'This is a hard moment, and many people who carry a lot feel it too.',
    choose: 'Choose the phrase you need most today.',
    showAs: 'Show as',
    i: 'I',
    you: 'You',
    insteadOf: 'Instead of:',
    try: 'Try:',
    ownLabel: 'Or write your own',
    ownPlaceholder: 'In your own words',
  },
  truth: {
    heading: 'How true does this feel right now?',
    options: [
      { id: 'yes', label: 'Yes', message: null },
      { id: 'partly', label: 'Partly', message: null },
      // "Not yet" shows the gentler words instead of a message.
      { id: 'not-yet', label: 'Not yet', message: '' },
    ] as Choice[],
    gentler: {
      single: 'Not yet? Try these words instead:',
      choose: 'Not yet? Try a gentler version of the phrase you chose:',
      pairs: 'Not yet? Try these gentler words instead:',
    },
    note: 'You don’t need to believe it fully for it to help.',
  },
  body: {
    heading: 'What happens in your body as you say it?',
    options: [
      {
        id: 'softer',
        label: 'Softer',
        message: 'Your body is taking the words in. Stay with that softness for one more breath.',
      },
      { id: 'same', label: 'The same', message: null },
      { id: 'tighter', label: 'Tighter', message: null },
    ] as Choice[],
    nowLabel: 'How activated do you feel now?',
    now: { very: null, somewhat: null, calm: 'Notice what helped you get here.' } as Record<
      SelfTalkLevel,
      string | null
    >,
  },
  reflect: {
    title: 'Reflect',
    several: 'A few questions, if you’d like.',
    label: 'In a few words',
    placeholder: 'Write a few words, or skip.',
    note: 'There’s no right answer.',
  },
  finish: {
    eyebrow: 'Your words',
    heading: 'That’s enough for now.',
    chosen: 'The phrase I chose',
    felt: 'How I felt',
    note: 'Come back to these words whenever you need them.',
    support:
      'If this brought up more than you can hold right now, stop here and reach out to someone you trust or your practitioner.',
    save: 'Save to My scripts',
    done: 'Done',
  },
  pauseScreen: {
    eyebrow: 'Paused',
    heading: 'Take all the time you need.',
    sub: 'Stopping is a choice, not a failure.',
    label: 'What would help right now?',
    options: [
      {
        id: 'look',
        label: 'Look around',
        message:
          'Keep your eyes open. Let them move slowly around the room, and find three things you can see.',
      },
      { id: 'feet', label: 'Feet on the floor', message: null },
      { id: 'breath', label: 'A longer breath out', message: null },
      { id: 'rest', label: 'Just rest', message: null },
    ] as Choice[],
    saved: 'Your place is saved. You can come back to this whenever you like.',
    support:
      'If you feel unsafe or overwhelmed, reach out to someone you trust or your practitioner.',
    resume: 'Carry on',
    stop: 'Finish for now',
    shorter: 'Try the shorter, body-first version',
  },
  shorter: {
    eyebrow: 'The shorter version',
    heading: 'Let your body go first.',
    steps: [
      'Press your feet into the floor and feel it push back.',
      'Breathe out slowly, longer than you breathe in, three times.',
      'Look around and find three things you can see.',
    ],
    lead: 'When you’re ready, and only if you want to, read the words slowly.',
    note: 'That’s enough for today.',
    finish: 'Finish',
  },
} as const;

/** The screens' small working messages. Ours, in the same words as the reflection tools' "My patterns". */
export const SELF_TALK_SAVE_TEXT = {
  save: SELF_TALK_TEXT.finish.save,
  saving: 'Saving…',
  saved: 'Saved to My scripts.',
  failed: 'We could not save this just now. Your answers are still here, so you can try again.',
} as const;

export type SelfTalkPhrase = {
  id: string;
  /** The words as "I". */
  text: string;
  /** The same words spoken to the person as "you". `null`: Caroline has not given them yet. */
  you: string | null;
  /** The gentler words shown under "Not yet". */
  gentler: string | null;
  /** The harsher words this replaces ("Instead of"), on a script made of pairs. */
  instead: string | null;
};

export type SelfTalkScript = {
  /** `single`: one set of words. `choose`: pick a phrase or write one. `pairs`: "Instead of / Try". */
  mode: 'single' | 'choose' | 'pairs';
  /** e.g. "Safety · Self-talk". */
  eyebrow: string;
  /** e.g. "About 3 minutes · Any time of day". */
  meta: string;
  whenToUse: string;
  /** The line under "The words" on the start screen. */
  wordsHint: string;
  /** The line under the words themselves, e.g. "Say it slowly, aloud or silently." */
  wordsNote: string;
  phrases: SelfTalkPhrase[];
  questions: string[];
  /** The label over what they wrote, on the last screen, e.g. "What I wrote". */
  wroteLabel: string;
};

/* ------------------------------------------------------------------ parsing */

const rec = (v: unknown): Record<string, unknown> | null =>
  v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;

const str = (v: unknown, max = 300): string | null => {
  if (typeof v !== 'string') return null;
  const t = v.trim();
  return t.length > 0 && t.length <= max ? t : null;
};

/** A script from the CMS, or `null` when anything essential is missing: never shown half-built. */
export function parseSelfTalkScript(raw: unknown): SelfTalkScript | null {
  const s = rec(raw);
  if (!s) return null;
  const mode = s.mode === 'single' || s.mode === 'choose' || s.mode === 'pairs' ? s.mode : null;
  const eyebrow = str(s.eyebrow, 60);
  const meta = str(s.meta, 120);
  const whenToUse = str(s.whenToUse);
  const wordsHint = str(s.wordsHint, 120);
  const wordsNote = str(s.wordsNote);
  const wroteLabel = str(s.wroteLabel, 60);
  if (!mode || !eyebrow || !meta || !whenToUse || !wordsHint || !wordsNote || !wroteLabel)
    return null;

  const phrases: SelfTalkPhrase[] = [];
  for (const rawPhrase of Array.isArray(s.phrases) ? s.phrases : []) {
    const p = rec(rawPhrase);
    const id = str(p?.id, 64);
    const text = str(p?.text);
    const instead = str(p?.instead);
    if (!p || !id || id === OWN_PHRASE || !text || phrases.some((x) => x.id === id)) return null;
    if (mode === 'pairs' && !instead) return null;
    phrases.push({ id, text, you: str(p.you), gentler: str(p.gentler), instead });
  }
  if (phrases.length === 0 || phrases.length > 20) return null;
  if (mode === 'single' && phrases.length !== 1) return null;

  const rawQuestions = Array.isArray(s.questions) ? s.questions : [];
  const questions = rawQuestions.map((q) => str(q)).filter((q): q is string => !!q);
  if (questions.length === 0 || questions.length !== rawQuestions.length || questions.length > 4)
    return null;

  return { mode, eyebrow, meta, whenToUse, wordsHint, wordsNote, phrases, questions, wroteLabel };
}

/**
 * Everything still to come from Caroline before a script can go live: shared messages first, then the
 * script's own gaps. Empty means its wording is complete.
 */
export function missingSelfTalkWording(script: SelfTalkScript): string[] {
  const T = SELF_TALK_TEXT;
  const gaps = (where: string, options: readonly Choice[]) =>
    options.filter((o) => o.message === null).map((o) => `${where}: message for "${o.label}"`);
  return [
    ...gaps(T.outline.truth.title, T.truth.options),
    ...gaps(T.outline.body.title, T.body.options),
    ...T.levels
      .filter((l) => T.body.now[l.id] === null)
      .map((l) => `${T.body.nowLabel} message for "${l.label}"`),
    ...gaps(T.pause, T.pauseScreen.options),
    ...script.phrases.flatMap((p) => [
      ...(p.you ? [] : [`"You" version of "${p.text}"`]),
      ...(p.gentler ? [] : [`Gentler words for "${p.text}"`]),
    ]),
  ];
}

/* ------------------------------------------------------------------- answers */

/** The phrase id of "Or write your own". */
export const OWN_PHRASE = 'own';

export type SelfTalkAnswers = {
  arrive: SelfTalkLevel | null;
  gesture: string | null;
  /** A phrase id, or `OWN_PHRASE`. Only asked for on a `choose` script. */
  phrase: string | null;
  own: string;
  /** Show the words as "you" rather than "I". */
  asYou: boolean;
  truth: string | null;
  body: string | null;
  now: SelfTalkLevel | null;
  /** One written answer per question, in order. */
  notes: string[];
};

export const emptySelfTalkAnswers = (): SelfTalkAnswers => ({
  arrive: null,
  gesture: null,
  phrase: null,
  own: '',
  asYou: false,
  truth: null,
  body: null,
  now: null,
  notes: [],
});

/** The I / You switch is offered only when every phrase has both. */
export const offersYou = (script: SelfTalkScript): boolean => script.phrases.every((p) => !!p.you);

/** A phrase as the member asked to see it. */
export const phraseText = (phrase: SelfTalkPhrase, answers: Pick<SelfTalkAnswers, 'asYou'>) =>
  answers.asYou && phrase.you ? phrase.you : phrase.text;

/**
 * The phrase carried through the rest of the steps: the one they chose, otherwise the first (as on the
 * shorter version when it is reached before choosing). `null` when they wrote their own.
 */
export function chosenPhrase(
  script: SelfTalkScript,
  answers: SelfTalkAnswers,
): SelfTalkPhrase | null {
  if (script.mode === 'choose' && answers.phrase === OWN_PHRASE && answers.own.trim()) return null;
  return script.phrases.find((p) => p.id === answers.phrase) ?? script.phrases[0]!;
}

/** The words to show on the last screen and the shorter version. */
export function chosenWords(script: SelfTalkScript, answers: SelfTalkAnswers): string {
  const phrase = chosenPhrase(script, answers);
  return phrase ? phraseText(phrase, answers) : answers.own.trim();
}

/** The gentler words under "Not yet": only the chosen phrase's, or both on a script made of pairs. */
export function gentlerWords(script: SelfTalkScript, answers: SelfTalkAnswers): string[] {
  const phrases = script.mode === 'pairs' ? script.phrases : [chosenPhrase(script, answers)];
  return phrases.map((p) => p?.gentler).filter((g): g is string => !!g);
}

/** Next stays quiet on The words until a phrase is chosen or written; every other step can be passed. */
export function canLeaveStep(
  script: SelfTalkScript,
  step: SelfTalkStep,
  answers: SelfTalkAnswers,
): boolean {
  if (step !== 'words' || script.mode !== 'choose') return true;
  return answers.phrase === OWN_PHRASE
    ? answers.own.trim().length > 0
    : script.phrases.some((p) => p.id === answers.phrase);
}

/** Where Next goes. "Very", on arriving or after the words, leads to the shorter version. */
export function afterStep(
  step: SelfTalkStep,
  answers: SelfTalkAnswers,
): SelfTalkStep | 'shorter' | 'finish' {
  if (step === 'arrive' && answers.arrive === 'very') return 'shorter';
  if (step === 'body' && answers.now === 'very') return 'shorter';
  return SELF_TALK_STEPS[SELF_TALK_STEPS.indexOf(step) + 1] ?? 'finish';
}

const FELT: Record<SelfTalkLevel, string> = {
  very: 'Very activated',
  somewhat: 'Somewhat activated',
  calm: 'Calm',
};

/** "Somewhat activated, then calm", or once when it did not change. `null` when they answered neither. */
export function howIFelt(answers: SelfTalkAnswers): string | null {
  const { arrive, now } = answers;
  if (arrive && now && arrive !== now) return `${FELT[arrive]}, then ${FELT[now].toLowerCase()}`;
  const one = arrive ?? now;
  return one ? FELT[one] : null;
}

/** What they wrote, without the questions they skipped. */
export const writtenNotes = (answers: SelfTalkAnswers): string[] =>
  answers.notes.map((n) => (n ?? '').trim()).filter((n) => n.length > 0);

/** What "Save to My scripts" keeps: the words, how they felt and what they wrote. */
export function selfTalkEntry(
  exercise: { slug: string; title: string },
  script: SelfTalkScript,
  answers: SelfTalkAnswers,
): { title: string; content: string; promptId: string; promptText: string } {
  const felt = howIFelt(answers);
  const wrote = writtenNotes(answers);
  return {
    title: exercise.title.slice(0, 200),
    content: [
      `“${chosenWords(script, answers)}”`,
      ...(felt ? [`${SELF_TALK_TEXT.finish.felt}\n${felt}`] : []),
      ...(wrote.length > 0 ? [`${script.wroteLabel}\n${wrote.join('\n')}`] : []),
    ]
      .join('\n\n')
      .slice(0, 20_000),
    promptId: exercise.slug,
    promptText: exercise.title,
  };
}

/* ------------------------------------------------------------ "Your place is saved" */

/** Where they stopped, kept on their own device. Nothing they wrote is in it. */
export type SelfTalkPlace = {
  step: SelfTalkStep;
  answers: Omit<SelfTalkAnswers, 'own' | 'notes'>;
};

export function placeToKeep(step: SelfTalkStep, answers: SelfTalkAnswers): SelfTalkPlace {
  const { arrive, gesture, phrase, asYou, truth, body, now } = answers;
  // Their own words are not kept, so they come back to the step where they wrote them.
  const wroteOwn = phrase === OWN_PHRASE;
  const later = SELF_TALK_STEPS.indexOf(step) > SELF_TALK_STEPS.indexOf('words');
  return {
    step: wroteOwn && later ? 'words' : step,
    answers: { arrive, gesture, phrase: wroteOwn ? null : phrase, asYou, truth, body, now },
  };
}

/** Reads a kept place back. Anything unexpected is dropped, and they simply start again. */
export function parsePlace(
  raw: unknown,
  script: SelfTalkScript,
): { step: SelfTalkStep; answers: SelfTalkAnswers } | null {
  const p = rec(raw);
  const a = rec(p?.answers);
  const step = SELF_TALK_STEPS.find((s) => s === p?.step);
  if (!step || !a) return null;
  const oneOf = <T extends string>(v: unknown, list: readonly { id: T }[]): T | null =>
    list.find((x) => x.id === v)?.id ?? null;
  const T = SELF_TALK_TEXT;
  return {
    step,
    answers: {
      ...emptySelfTalkAnswers(),
      arrive: oneOf(a.arrive, T.levels),
      gesture: oneOf(a.gesture, T.settle.gestures),
      phrase: oneOf(a.phrase, script.phrases),
      asYou: a.asYou === true && offersYou(script),
      truth: oneOf(a.truth, T.truth.options),
      body: oneOf(a.body, T.body.options),
      now: oneOf(a.now, T.levels),
    },
  };
}
