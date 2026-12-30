/**
 * Rituals: guided exercises drawn screen by screen from Caroline's "Rituals for App Developer"
 * (Dec 2026). All of a ritual's wording is content (`ritual` on the Sanity `guidedExercise`), made of
 * a few kinds of block, so changing words or adding a ritual needs no code. What every ritual shares
 * (the button names, the order of the screens, when an answer changes the words) is here, used by the
 * website and the app. The reminder rules are in ./ritual-reminders.
 *
 * Privacy: what a member chooses and writes stays in memory and is gone when they leave the ritual.
 * The only things kept on their own device are a writing box that a later screen fills in again
 * (`prefillFrom`), the choices marked `remember`, and a word chosen for today (`today`), which is
 * cleared at midnight. None of it is ever sent anywhere.
 */
import {
  belongDot,
  isLayeredScene,
  isRitualScene,
  litDots,
  RITUAL_SCENES,
  type RitualScene,
} from './ritual-pictures';
import { localDay, parseRitualReminders, type RitualReminders } from './ritual-reminders';

/** The words every ritual shares, exactly as on Caroline's screens. */
export const RITUAL_TEXT = {
  back: 'Back',
  pause: 'Pause',
  stepOf: (n: number, total: number) => `Step ${n} of ${total}`,
  whyThisHelps: 'Why this helps',
  whyThisStep: 'Why this step:',
  myReminders: 'My reminders',
  setReminders: 'Set my reminders',
  next: 'Next',
  finish: 'Finish',
  notNow: 'Not now',
  done: 'Done',
  needToStop: 'I need to stop',
  carryOn: 'Carry on',
  finishForNow: 'Finish for now',
  reminders: {
    eyebrow: 'Your reminders',
    heading: 'When shall we invite you back?',
    save: 'Save my reminders',
    setEyebrow: 'Your reminders are set',
    setHeading: 'How you’ll be invited back',
    from: 'TNSI',
    // The document asks for these to be said but gives no words for them: ours, for Caroline to check.
    moved: 'That time has already passed today, so this one will come tomorrow.',
    tomorrow: 'Tomorrow',
    off: 'Notifications are turned off for TNSI, so reminders can’t reach you. You can turn them on in your phone’s settings.',
    openSettings: 'Open settings',
    date: 'Date',
    pickDate: 'Choose a date first, then save.',
    pickLater: 'That time has already passed today. Choose a later time or another day.',
    /** From Sunday, as `weekday` counts. The screens start the row at Monday. */
    days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    dayNames: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  },
} as const;

export type RitualOption = { id: string; label: string; message: string | null };

/** One moment of a picture: what the screen says and what the button says until it moves on. */
export type RitualPictureState = {
  id: string;
  /** Takes the place of the screen's heading. */
  heading: string | null;
  text: string | null;
  button: string | null;
  /** The words while they are holding it, and when they let go too soon. None: the same words. */
  during: string | null;
  early: string | null;
  /** The words while the toggle named in `other` is on. */
  otherText: string | null;
  otherButton: string | null;
  /** What the picture is doing, for a screen reader. */
  describe: string;
};

/**
 * One piece of a screen. `when` shows it only for some answers: `fit=too-big`, `fit!=too-big`, or
 * `fit=` for "nothing chosen yet". A switched-on toggle has the value `on`. `&` asks for both.
 * `{choice id}` inside a quote is replaced by the chosen option's name in lower case.
 */
export type RitualBlock = { when: string | null } & (
  | { type: 'text'; text: string; size: 'large' | 'small' }
  | { type: 'label'; text: string }
  /** The words to say, in the gold box, one entry per line. */
  | { type: 'quote'; lines: string[] }
  /** The gold line with the italic words under it. */
  | { type: 'line'; text: string }
  /** The same, naming another ritual, which is a link. Left out until that ritual is live. */
  | { type: 'link'; text: string; name: string; slug: string }
  /** A gold-outlined message that always shows. */
  | { type: 'notice'; text: string }
  /** "Why this step", in gold. */
  | { type: 'reason'; text: string }
  /** A gold-outlined box with a small gold name, e.g. "What you just practised". */
  | { type: 'card'; name: string; text: string }
  /** A picture they touch. Which moment it is at is an answer: its state's id, or nothing at first. */
  | {
      type: 'picture';
      id: string;
      scene: RitualScene;
      states: RitualPictureState[];
      /** The choice it shows (their word, or a light for each), or the box whose words are on it. */
      from: string | null;
      /** The toggle that changes its words and where it stops. */
      other: string | null;
      /** The small words on the card, and its word until they choose. */
      label: string | null;
      word: string | null;
    }
  /** The words and the button that go with a picture. */
  | { type: 'guide'; picture: string }
  /** A list. With words over it, in a box; `numbered` for steps to follow, each "**name**" then words. */
  | { type: 'points'; text: string | null; lines: string[]; numbered: boolean }
  /** A button among the words, leading to another screen. */
  | { type: 'button'; text: string; to: string }
  | {
      type: 'choice';
      id: string;
      text: string | null;
      columns: 1 | 2 | 3;
      /** The words in the box until something is chosen. */
      start: string | null;
      /** What `{id}` says in a quote until something is chosen. */
      startWord: string | null;
      options: RitualOption[];
      /** They can choose as many as they like. */
      multiple: boolean;
      /** With `multiple`: the words after they take one away and others are left. */
      removed: string | null;
      /** A writing box that is used instead of the choice when it is filled in. */
      own: string | null;
      /** Kept on their device until midnight, with `own`. */
      today: boolean;
      /** Kept on their device and chosen already next time. They can always change it. */
      remember: boolean;
    }
  | {
      type: 'toggle';
      id: string;
      text: string;
      /** Shown while it is on. */
      message: string | null;
      /** Kept on the member's own device for next time. */
      remember: boolean;
      /** A choice that switches this off again whenever it changes. */
      clearedBy: string | null;
    }
  | {
      type: 'input';
      id: string;
      text: string;
      placeholder: string | null;
      /** The line's name when it is shown back; the label without "…" unless given. */
      answerLabel: string | null;
      /** Starts with what was written in this other box, kept on the device. */
      prefillFrom: string | null;
      /** The most letters, for a box that is one word on one line. */
      max: number | null;
    }
  | {
      type: 'counts';
      items: { label: string; number: string; note: string; when: string | null }[];
    }
  /** Shows back what was written in these boxes, leaving out the empty ones. */
  | { type: 'answers'; ids: string[] }
);

export type RitualRole =
  'why' | 'step' | 'finish' | 'quick' | 'look-back' | 'look-back-end' | 'pause' | 'extra';

/** A button in place of the usual one, leading to a screen by its id, or to `start`. */
export type RitualWay = {
  text: string;
  to: string;
  second: boolean;
  when: string | null;
  /** The choice it opens again with nothing chosen. */
  clears: string | null;
};

export type RitualScreen = {
  id: string;
  role: RitualRole;
  /** Steps only: which numbered step this screen belongs to. */
  step: number | null;
  eyebrow: string;
  heading: string;
  /** The heading for one of the answers, where it is different. */
  otherHeading: { when: string; text: string } | null;
  blocks: RitualBlock[];
  /** The small line above the button. */
  note: string | null;
  /** The main button's words, where they differ from screen to screen. */
  next: string | null;
  /** The second button's words. */
  second: string | null;
  /** Buttons that lead somewhere else. The first one that applies takes the usual one's place. */
  ways: RitualWay[];
  /** How far the lights have gone down (an index into RITUAL_SHADES). */
  shade: number;
};

export type Ritual = {
  eyebrow: string;
  tagline: string;
  useWhen: string;
  intro: string;
  outline: { title: string; time: string }[];
  begin: string;
  /** The short version's button. Some rituals have no short version. */
  short: string | null;
  /** The look-back link. Some rituals have no look-back. */
  lookBack: string | null;
  /** Another link on the first screen, e.g. "Real water". */
  link: { text: string; to: string } | null;
  screens: RitualScreen[];
  reminders: RitualReminders;
};

/** Background, and the boxes on it. Shade 0 is every ritual; The PowerDown Ritual goes darker. */
export const RITUAL_SHADES = [
  { background: '#0F1C2E', box: '#162447' },
  { background: '#0D1828', box: '#142040' },
  { background: '#0B1420', box: '#111B36' },
  { background: '#080F19', box: '#0E172E' },
  { background: '#060A12', box: '#0B1226' },
] as const;

export const RITUAL_COLORS = {
  text: '#F3EFE6',
  soft: '#C9CCD3',
  gold: '#D9B56A',
  button: '#B08A3C',
  onButton: '#0F1C2E',
  border: '#2C3C5E',
  placeholder: '#9AA3B5',
  card: '#F3EFEA',
  onCard: '#0F1C2E',
} as const;

/* ------------------------------------------------------------------ parsing */

type Raw = Record<string, unknown>;
const record = (v: unknown): Raw | null =>
  v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : null;
const str = (v: unknown, max = 600): string | null => {
  if (typeof v !== 'string') return null;
  const t = v.trim();
  return t.length > 0 && t.length <= max ? t : null;
};
const ID = /^[a-z0-9-]{1,40}$/;
const id = (v: unknown): string | null => (typeof v === 'string' && ID.test(v) ? v : null);
/** `|` between two or more answers means any of them; an empty one means nothing chosen. */
const WHEN = /^([a-z0-9-]{1,40})(!?=)([a-z0-9|-]{0,120})$/;
/** The answers a `when` asks about. */
const whenIds = (when: string): string[] => when.split('&').map((part) => WHEN.exec(part)![1]!);

/** Every entry parsed, or `null` when any is not valid: a screen is never shown with words missing. */
function all<T>(v: unknown, parse: (x: unknown) => T | null): T[] | null {
  if (!Array.isArray(v)) return null;
  const out: T[] = [];
  for (const x of v) {
    const parsed = parse(x);
    if (parsed === null) return null;
    out.push(parsed);
  }
  return out;
}
const some = <T>(v: T[] | null): T[] | null => (v && v.length > 0 ? v : null);

/** A `when` that is there but malformed makes the block invalid (`undefined`). */
const parseWhen = (v: unknown): string | null | undefined =>
  v === null || v === undefined || v === ''
    ? null
    : typeof v === 'string' && v.split('&').every((part) => WHEN.test(part))
      ? v
      : undefined;

function parseOption(v: unknown): RitualOption | null {
  const o = record(v);
  const optionId = id(o?.id);
  const label = str(o?.label, 80);
  return o && optionId && label ? { id: optionId, label, message: str(o.message) } : null;
}

function parsePictureState(v: unknown): RitualPictureState | null {
  const s = record(v);
  const stateId = id(s?.id);
  const describe = str(s?.describe, 300);
  if (!s || !stateId || !describe) return null;
  return {
    id: stateId,
    heading: str(s.heading, 200),
    text: str(s.text),
    button: str(s.button, 80),
    during: str(s.during),
    early: str(s.early),
    otherText: str(s.otherText),
    otherButton: str(s.otherButton, 80),
    describe,
  };
}

function parseBlock(v: unknown): RitualBlock | null {
  const b = record(v);
  const when = parseWhen(b?.when);
  if (!b || when === undefined) return null;
  const text = str(b.text);
  const lines = some(all(b.lines, (x) => str(x)));
  switch (b.type) {
    case 'text':
      return text
        ? { type: 'text', when, text, size: b.size === 'small' ? 'small' : 'large' }
        : null;
    case 'label':
    case 'line':
    case 'notice':
    case 'reason':
      return text ? { type: b.type, when, text } : null;
    case 'quote':
      return lines ? { type: 'quote', when, lines } : null;
    case 'points':
      return lines ? { type: 'points', when, text, lines, numbered: b.numbered === true } : null;
    case 'button': {
      const to = id(b.to);
      return text && to ? { type: 'button', when, text, to } : null;
    }
    case 'answers': {
      const ids = some(all(b.lines, id));
      return ids ? { type: 'answers', when, ids } : null;
    }
    case 'link': {
      const name = str(b.name, 120);
      const slug = str(b.slug, 64);
      return text && name && slug && text.includes(name)
        ? { type: 'link', when, text, name, slug }
        : null;
    }
    case 'card': {
      const name = str(b.name, 120);
      return text && name ? { type: 'card', when, name, text } : null;
    }
    case 'picture': {
      const blockId = id(b.id);
      const states = some(all(b.states, parsePictureState));
      if (!blockId || !isRitualScene(b.scene) || !states) return null;
      // A picture with a moment missing could not be finished.
      if (states.length !== RITUAL_SCENES[b.scene].touch.length) return null;
      return {
        type: 'picture',
        when,
        id: blockId,
        scene: b.scene,
        states,
        from: id(b.from),
        other: id(b.other),
        label: str(b.label, 80),
        word: str(b.startWord, 40),
      };
    }
    case 'guide': {
      const picture = id(b.picture);
      return picture ? { type: 'guide', when, picture } : null;
    }
    case 'choice': {
      const blockId = id(b.id);
      const options = some(all(b.options, parseOption));
      if (!blockId || !options) return null;
      return {
        type: 'choice',
        when,
        id: blockId,
        text,
        columns: b.columns === 1 || b.columns === 3 ? b.columns : 2,
        start: str(b.start),
        startWord: str(b.startWord, 40),
        options,
        multiple: b.multiple === true,
        removed: str(b.removed),
        own: id(b.own),
        today: b.today === true,
        remember: b.remember === true,
      };
    }
    case 'toggle': {
      const blockId = id(b.id);
      return blockId && text
        ? {
            type: 'toggle',
            when,
            id: blockId,
            text,
            message: str(b.start),
            remember: b.remember === true,
            clearedBy: id(b.clearedBy),
          }
        : null;
    }
    case 'input': {
      const blockId = id(b.id);
      return blockId && text
        ? {
            type: 'input',
            when,
            id: blockId,
            text,
            placeholder: str(b.placeholder, 120),
            answerLabel: str(b.answerLabel, 160),
            prefillFrom: id(b.prefillFrom),
            max: typeof b.max === 'number' && b.max > 0 ? Math.floor(b.max) : null,
          }
        : null;
    }
    case 'counts': {
      const items = some(
        all(b.counts, (x) => {
          const c = record(x);
          const itemWhen = parseWhen(c?.when);
          const label = str(c?.label, 40);
          const number = str(c?.number, 4);
          const note = str(c?.note, 60);
          return label && number && note && itemWhen !== undefined
            ? { label, number, note, when: itemWhen }
            : null;
        }),
      );
      return items ? { type: 'counts', when, items } : null;
    }
    default:
      return null;
  }
}

const ROLES: readonly RitualRole[] = [
  'why',
  'step',
  'finish',
  'quick',
  'look-back',
  'look-back-end',
  'pause',
  'extra',
];

function parseWay(v: unknown): RitualWay | null {
  const w = record(v);
  const text = str(w?.text, 60);
  const to = id(w?.to);
  const when = parseWhen(w?.when);
  return w && text && to && when !== undefined
    ? { text, to, second: w.second === true, when, clears: id(w.clears) }
    : null;
}

function parseScreen(v: unknown): RitualScreen | null {
  const s = record(v);
  const screenId = id(s?.id);
  const role = ROLES.find((r) => r === s?.role);
  const eyebrow = str(s?.eyebrow, 80);
  const heading = str(s?.heading, 200);
  const blocks = some(all(s?.blocks, parseBlock));
  const ways = all(s?.ways ?? [], parseWay);
  if (!s || !screenId || !role || !eyebrow || !heading || !blocks || !ways) return null;
  const step = typeof s.step === 'number' && Number.isInteger(s.step) && s.step > 0 ? s.step : null;
  if (role === 'step' && step === null) return null;
  const other = record(s.otherHeading);
  const otherWhen = parseWhen(other?.when);
  const otherText = str(other?.text, 200);
  if (other && (!otherWhen || !otherText)) return null;
  const shade = typeof s.shade === 'number' && RITUAL_SHADES[s.shade] ? s.shade : 0;
  return {
    id: screenId,
    role,
    step,
    eyebrow,
    heading,
    otherHeading: otherWhen && otherText ? { when: otherWhen, text: otherText } : null,
    blocks,
    note: str(s.note, 300),
    next: str(s.next, 60),
    second: str(s.second, 60),
    ways,
    shade,
  };
}

/** A complete ritual, or `null`: a half-edited one is "not available", never a broken screen. */
export function parseRitual(raw: unknown): Ritual | null {
  const r = record(raw);
  if (!r) return null;
  const eyebrow = str(r.eyebrow, 80);
  const tagline = str(r.tagline, 160);
  const useWhen = str(r.useWhen, 300);
  const intro = str(r.intro, 800);
  const begin = str(r.begin, 60);
  const short = str(r.short, 60);
  const lookBack = str(r.lookBack, 60);
  const outline = some(
    all(r.outline, (x) => {
      const o = record(x);
      const title = str(o?.title, 80);
      const time = str(o?.time, 20);
      return title && time ? { title, time } : null;
    }),
  );
  const screens = all(r.screens, parseScreen);
  const reminders = parseRitualReminders(r.reminders);
  if (!eyebrow || !tagline || !useWhen || !intro || !begin) return null;
  if (!outline || !screens || !reminders) return null;

  const rawLink = record(r.link);
  const link = rawLink && parseWay(rawLink);
  if (rawLink && !link) return null;

  // Every kind of screen once, any number of steps in order, and names that are not used twice. There
  // can be a second way to finish, and extra screens, as long as something leads to them.
  if (new Set(screens.map((s) => s.id)).size !== screens.length) return null;
  for (const role of ROLES) {
    const n = screens.filter((s) => s.role === role).length;
    if (role === 'extra') continue;
    const optional = role === 'quick' ? short : role.startsWith('look-back') ? lookBack : role;
    const needed = optional ? 1 : 0;
    if (role === 'step' || role === 'finish' ? n === 0 : n !== needed) return null;
  }
  const steps = screens.filter((s) => s.role === 'step').map((s) => s.step!);
  if (steps.some((n, i) => n > outline.length || (i > 0 && n < steps[i - 1]!))) return null;

  // An answer named in a `when`, a quote or an "answers" box must exist, or words would go missing.
  const blocks = screens.flatMap((s) => s.blocks);
  const ways = screens.flatMap((s) => s.ways);
  const leadsTo = [
    ...(link ? [link.to] : []),
    ...ways.map((w) => w.to),
    ...blocks.flatMap((b) => (b.type === 'button' ? [b.to] : [])),
  ];
  if (leadsTo.some((to) => to !== 'start' && !screens.some((s) => s.id === to))) return null;
  // An extra screen with no main button of its own would be a dead end.
  const isEnd = (s: RitualScreen) => !s.ways.some((w) => !w.second && !w.when);
  if (screens.some((s) => s.role === 'extra' && isEnd(s))) return null;

  const known = new Set(blocks.flatMap((b) => ('id' in b ? [b.id] : [])));
  const asks = (when: string | null) => !when || whenIds(when).every((x) => known.has(x));
  if (ways.some((w) => !asks(w.when) || (w.clears && !known.has(w.clears)))) return null;
  const pictures = new Set(blocks.flatMap((b) => (b.type === 'picture' ? [b.id] : [])));
  if (screens.some((s) => s.otherHeading && !asks(s.otherHeading.when))) return null;
  const inputs = new Set(blocks.flatMap((b) => (b.type === 'input' ? [b.id] : [])));
  for (const b of blocks) {
    const whens = [b.when, ...(b.type === 'counts' ? b.items.map((i) => i.when) : [])];
    if (!whens.every(asks)) return null;
    if (b.type === 'answers' && !b.ids.every((x) => inputs.has(x))) return null;
    if (b.type === 'input' && b.prefillFrom && !inputs.has(b.prefillFrom)) return null;
    if (b.type === 'toggle' && b.clearedBy && !known.has(b.clearedBy)) return null;
    if (b.type === 'choice' && b.own && !inputs.has(b.own)) return null;
    if (b.type === 'guide' && !pictures.has(b.picture)) return null;
    if (b.type === 'picture' && [b.from, b.other].some((x) => x && !known.has(x))) return null;
  }
  return {
    eyebrow,
    tagline,
    useWhen,
    intro,
    outline,
    begin,
    short,
    lookBack,
    link: link ? { text: link.text, to: link.to } : null,
    screens,
    reminders,
  };
}

/** The other rituals this one names in a link. */
export const linkedRituals = (ritual: Ritual): string[] =>
  ritual.screens.flatMap((s) => s.blocks).flatMap((b) => (b.type === 'link' ? [b.slug] : []));

/** Leaves out the whole sentence about a ritual that members cannot open yet. */
export const withLiveLinks = (ritual: Ritual, live: readonly string[]): Ritual => ({
  ...ritual,
  screens: ritual.screens.map((s) => ({
    ...s,
    blocks: s.blocks.filter((b) => b.type !== 'link' || live.includes(b.slug)),
  })),
});

/* --------------------------------------------------------------------- flow */

/** `start`, `reminders` and `reminders-set` are the same for every ritual; the rest are its screens. */
export type RitualPlace = 'start' | 'reminders' | 'reminders-set' | (string & {});

/** Chosen option ids, `on` for a toggle, or the words written, by block id. */
export type RitualAnswers = Record<string, string>;

export const ritualScreen = (ritual: Ritual, role: Exclude<RitualRole, 'step'>): RitualScreen =>
  ritual.screens.find((s) => s.role === role)!;

export const ritualSteps = (ritual: Ritual): RitualScreen[] =>
  ritual.screens.filter((s) => s.role === 'step');

/** Begin: "Why this helps" the first time only, then straight to the first step. */
export const placeAfterBegin = (ritual: Ritual, seenWhy: boolean): RitualPlace =>
  seenWhy ? ritualSteps(ritual)[0]!.id : ritualScreen(ritual, 'why').id;

/** Where the main button leads. */
export function placeAfter(ritual: Ritual, screen: RitualScreen): RitualPlace {
  switch (screen.role) {
    case 'why':
      return ritualSteps(ritual)[0]!.id;
    case 'step': {
      const steps = ritualSteps(ritual);
      return steps[steps.indexOf(screen) + 1]?.id ?? ritualScreen(ritual, 'finish').id;
    }
    case 'finish':
      return 'reminders';
    case 'look-back':
      return ritualScreen(ritual, 'look-back-end').id;
    default:
      return 'start';
  }
}

export type RitualButton = {
  label: string;
  to: RitualPlace | 'begin' | 'resume';
  /** An answer to empty on the way. */
  clears?: string;
};

export type RitualButtons = {
  main: RitualButton | null;
  /** The main button is an outline until the picture on the screen is done. It always works. */
  quiet: boolean;
  second: RitualButton | null;
  canStop: boolean;
};

/** The buttons under a screen. The website cannot send reminders, so it never offers them. */
export function ritualButtons(
  ritual: Ritual,
  screen: RitualScreen,
  answers: RitualAnswers,
  canRemind: boolean,
): RitualButtons {
  const usual = usualButtons(ritual, screen, answers, canRemind);
  const way = (second: boolean): RitualButton | undefined => {
    const w = screen.ways.find((x) => x.second === second && isShown(x.when, answers));
    return w && { label: w.text, to: w.to, ...(w.clears ? { clears: w.clears } : {}) };
  };
  return { ...usual, main: way(false) ?? usual.main, second: way(true) ?? usual.second };
}

function usualButtons(
  ritual: Ritual,
  screen: RitualScreen,
  answers: RitualAnswers,
  canRemind: boolean,
): RitualButtons {
  const T = RITUAL_TEXT;
  const to = placeAfter(ritual, screen);
  const button = (label: string, target: RitualButton['to'] = to) => ({ label, to: target });
  const none = { quiet: false, second: null, canStop: false };
  switch (screen.role) {
    case 'why':
      return { ...none, main: button(screen.next ?? T.next) };
    case 'step': {
      const last = ritualSteps(ritual).at(-1) === screen;
      const main = button(screen.next ?? (last ? T.finish : T.next));
      // "Once was enough today" goes on to the same place as Next.
      const quiet = screen.blocks.some(
        (b) => b.type === 'picture' && isShown(b.when, answers) && !isPictureDone(b, answers),
      );
      return { ...none, quiet, main, second: screen.second ? button(screen.second) : null };
    }
    case 'finish': {
      const done = button(screen.second ?? T.done, 'start');
      return canRemind
        ? { ...none, main: button(T.setReminders), second: done }
        : { ...none, main: done };
    }
    case 'quick':
      return {
        ...none,
        main: button(screen.next ?? T.done),
        second: screen.second ? button(screen.second, 'begin') : null,
        canStop: true,
      };
    case 'look-back':
      return {
        ...none,
        main: canFinishLookBack(screen, answers) ? button(T.finish) : null,
        second: button(T.notNow, 'start'),
      };
    case 'look-back-end':
    case 'extra':
      return { ...none, main: button(T.done) };
    case 'pause':
      return {
        ...none,
        main: button(T.carryOn, 'resume'),
        second: button(T.finishForNow, 'start'),
      };
  }
}

/** One visit: where they are, how they got there, and what they have answered so far. */
export type RitualVisit = {
  place: RitualPlace;
  history: RitualPlace[];
  paused: boolean;
  answers: RitualAnswers;
};

export const newVisit = (
  ritual: Ritual,
  kept: RitualKept,
  place: RitualPlace = 'start',
  now: Date = new Date(),
): RitualVisit => ({
  place,
  history: place === 'start' ? [] : ['start'],
  paused: false,
  answers: ritualStartingAnswers(ritual, kept, now),
});

/** Where the answers keep how far they have got with a picture (see `Touching`). Never kept longer. */
export const pictureMark = (picture: { id: string }): string => `${picture.id}.mark`;

/** A screen's picture starts from the beginning every time the screen opens. */
function freshPictures(ritual: Ritual, place: RitualPlace, answers: RitualAnswers): RitualAnswers {
  const next = { ...answers };
  for (const b of ritual.screens.find((s) => s.id === place)?.blocks ?? []) {
    if (b.type !== 'picture') continue;
    delete next[b.id];
    delete next[pictureMark(b)];
    if (b.other) delete next[b.other];
  }
  return next;
}

export function moveTo(
  ritual: Ritual,
  visit: RitualVisit,
  place: RitualPlace,
  clears?: string,
): RitualVisit {
  const answers = freshPictures(ritual, place, visit.answers);
  if (clears) delete answers[clears];
  return { place, history: [...visit.history, visit.place], paused: false, answers };
}

/** Back closes Pause first. From the first screen there is nowhere to go: `null` leaves the ritual. */
export function backFrom(ritual: Ritual, visit: RitualVisit): RitualVisit | null {
  if (visit.paused) return { ...visit, paused: false };
  const place = visit.history.at(-1);
  if (place === undefined) return null;
  const answers = freshPictures(ritual, place, visit.answers);
  return { ...visit, place, history: visit.history.slice(0, -1), answers };
}

/** Pause keeps everything else filled in, and always asks its own question afresh. */
export function pauseVisit(ritual: Ritual, visit: RitualVisit): RitualVisit {
  const answers = { ...visit.answers };
  for (const b of ritualScreen(ritual, 'pause').blocks) if ('id' in b) delete answers[b.id];
  return { ...visit, paused: true, answers };
}

/** What a reminder or a link may open. Anything else opens the first screen. */
export function placeToOpen(ritual: Ritual, open: unknown): RitualPlace {
  if (open === 'reminders') return 'reminders';
  if ((open === 'quick' && ritual.short) || (open === 'look-back' && ritual.lookBack)) {
    return ritualScreen(ritual, open).id;
  }
  return 'start';
}

export function isShown(when: string | null, answers: RitualAnswers): boolean {
  return (when ? when.split('&') : []).every((part) => {
    const m = WHEN.exec(part);
    if (!m) return true;
    const matches = m[3]!.split('|').includes(answers[m[1]!] ?? '');
    return m[2] === '=' ? matches : !matches;
  });
}

/** The look-back shows "Finish" only once they have chosen; every other screen always goes on. */
export const canFinishLookBack = (screen: RitualScreen, answers: RitualAnswers): boolean =>
  screen.blocks.some((b) => b.type === 'choice' && !!answers[b.id]);

/** What is chosen, in the order they chose. After one is taken away the answer ends in a comma. */
export const chosenOptions = (
  block: Extract<RitualBlock, { type: 'choice' }>,
  answers: RitualAnswers,
): RitualOption[] =>
  (answers[block.id] ?? '')
    .split(',')
    .flatMap((optionId) => block.options.find((o) => o.id === optionId) ?? []);

/**
 * Chooses an option, switching off any toggle that starts again with each new choice and emptying a
 * box that would be used instead of it. With `multiple`, choosing it again takes it away.
 */
export function chooseOption(
  screen: RitualScreen,
  answers: RitualAnswers,
  choiceId: string,
  optionId: string,
): RitualAnswers {
  const next = { ...answers, [choiceId]: optionId };
  const choice = screen.blocks.find((b) => b.type === 'choice' && b.id === choiceId);
  if (choice?.type === 'choice' && choice.multiple) {
    const ids = chosenOptions(choice, answers).map((o) => o.id);
    const left = ids.filter((x) => x !== optionId);
    if (left.length === ids.length) next[choiceId] = [...ids, optionId].join(',');
    else if (left.length > 0) next[choiceId] = `${left.join(',')},`;
    else delete next[choiceId];
  }
  if (choice?.type === 'choice' && choice.own) delete next[choice.own];
  for (const b of screen.blocks) {
    if (b.type === 'toggle' && b.clearedBy === choiceId) delete next[b.id];
  }
  return next;
}

export function switchToggle(answers: RitualAnswers, toggleId: string): RitualAnswers {
  const next = { ...answers };
  if (next[toggleId]) delete next[toggleId];
  else next[toggleId] = 'on';
  return next;
}

/** The words in the box under a choice. */
export const choiceMessage = (
  block: Extract<RitualBlock, { type: 'choice' }>,
  answers: RitualAnswers,
): string | null => {
  if (block.multiple && answers[block.id]?.endsWith(',')) return block.removed;
  const chosen = chosenOptions(block, answers).at(-1);
  return chosen ? chosen.message : block.start;
};

/* ----------------------------------------------------------------- pictures */

export type RitualPicture = Extract<RitualBlock, { type: 'picture' }>;
/** What a finger is doing to the picture just now. Never kept. */
export type RitualHand = 'during' | 'early' | null;

export const pictureStateIndex = (picture: RitualPicture, answers: RitualAnswers): number =>
  Math.max(
    0,
    picture.states.findIndex((s) => s.id === answers[picture.id]),
  );

export const isPictureDone = (picture: RitualPicture, answers: RitualAnswers): boolean =>
  pictureStateIndex(picture, answers) === picture.states.length - 1;

/** On to the next moment. From the last one, "Start again" goes back to how the screen opened. */
export function movePicture(
  picture: RitualPicture,
  answers: RitualAnswers,
  mark?: string,
): RitualAnswers {
  const state = picture.states[pictureStateIndex(picture, answers) + 1];
  const next = markPicture(picture, answers, mark);
  if (state) next[picture.id] = state.id;
  else delete next[picture.id];
  return next;
}

/** Keeps how far they have got while they pause or lift their finger. */
export function markPicture(
  picture: RitualPicture,
  answers: RitualAnswers,
  mark: string | undefined,
): RitualAnswers {
  const next = { ...answers };
  if (mark === undefined) delete next[pictureMark(picture)];
  else next[pictureMark(picture)] = mark;
  return next;
}

/**
 * What their choices light. On a circle, the gold lights they touched or one for each choice; in the
 * layered pictures, which options are chosen, by their place in the list.
 */
export function litLights(
  ritual: Ritual,
  picture: RitualPicture,
  answers: RitualAnswers,
): number[] {
  const choice = choiceBehind(ritual, picture);
  if (!choice) return litDots(answers[pictureMark(picture)]);
  const places = chosenOptions(choice, answers).map((o) => choice.options.indexOf(o));
  return isLayeredScene(picture.scene) ? places : places.map(belongDot);
}

/** The words and the button's words for a picture as it is now. */
export function pictureWords(
  picture: RitualPicture,
  answers: RitualAnswers,
  hand: RitualHand = null,
): { text: string | null; button: string | null } {
  const state = picture.states[pictureStateIndex(picture, answers)]!;
  const other = !!picture.other && !!answers[picture.other];
  const text = (other && state.otherText) || state.text;
  return {
    text: (hand && state[hand]) || text,
    button: (other && state.otherButton) || state.button,
  };
}

const choiceBehind = (ritual: Ritual, picture: RitualPicture) =>
  ritual.screens
    .flatMap((s) => s.blocks)
    .find(
      (b): b is Extract<RitualBlock, { type: 'choice' }> =>
        b.type === 'choice' && b.id === picture.from,
    );

/** Their word for the card: what they wrote, else what they chose, else the card's own. */
export function wordOnCard(ritual: Ritual, picture: RitualPicture, answers: RitualAnswers): string {
  const choice = choiceBehind(ritual, picture);
  // A writing box: the picture shows the words as they type them.
  if (!choice) return (picture.from && answers[picture.from]?.trim()) || (picture.word ?? '');
  const own = choice.own ? answers[choice.own]?.trim() : '';
  return own || chosenOptions(choice, answers)[0]?.label.toLowerCase() || (picture.word ?? '');
}

/** The heading, which can change with a picture or an answer. */
export function screenHeading(screen: RitualScreen, answers: RitualAnswers): string {
  for (const b of screen.blocks) {
    const heading =
      b.type === 'picture' &&
      isShown(b.when, answers) &&
      b.states[pictureStateIndex(b, answers)]!.heading;
    if (heading) return heading;
  }
  const other = screen.otherHeading;
  return other && isShown(other.when, answers) ? other.text : screen.heading;
}

/** What a screen reader says after a picture moves on: what it is doing, then the new words. */
export function pictureSpoken(
  ritual: Ritual,
  screen: RitualScreen,
  picture: RitualPicture,
  answers: RitualAnswers,
): string {
  const state = picture.states[pictureStateIndex(picture, answers)]!;
  const shown = screen.blocks.flatMap((b) => {
    if (!b.when?.startsWith(`${picture.id}=`) || !isShown(b.when, answers)) return [];
    if (b.type === 'quote') return quoteLines(ritual, b.lines, answers);
    return b.type === 'text' || b.type === 'label' || b.type === 'choice' ? [b.text ?? ''] : [];
  });
  return [state.describe, state.heading, pictureWords(picture, answers).text, ...shown]
    .filter(Boolean)
    .join(' ');
}

/** The lines of a quote, with `{choice id}` filled in from what was chosen. */
export function quoteLines(ritual: Ritual, lines: string[], answers: RitualAnswers): string[] {
  return lines.map((line) =>
    line.replace(/\{([a-z0-9-]+)\}/g, (whole, choiceId: string) => {
      for (const b of ritual.screens.flatMap((s) => s.blocks)) {
        if (b.type !== 'choice' || b.id !== choiceId) continue;
        const chosen = b.options.find((o) => o.id === answers[choiceId]);
        return chosen ? chosen.label.toLowerCase() : (b.startWord ?? whole);
      }
      return whole;
    }),
  );
}

/** What they wrote, for the "answers" box. Empty lines are left out; no lines means no box. */
export function writtenAnswers(
  ritual: Ritual,
  ids: string[],
  answers: RitualAnswers,
): { id: string; label: string; value: string }[] {
  const inputs = ritual.screens.flatMap((s) => s.blocks).filter((b) => b.type === 'input');
  return ids.flatMap((inputId) => {
    const input = inputs.find((b) => b.id === inputId);
    const value = answers[inputId]?.trim();
    // A box that is not on screen for the choice they ended with is not one of their answers.
    if (!input || !value || !isShown(input.when, answers)) return [];
    return [{ id: inputId, label: input.answerLabel ?? input.text.replace(/…$/, ''), value }];
  });
}

/** `**bold**` words, as on the screens. */
export const boldParts = (text: string): { text: string; bold: boolean }[] =>
  text
    .split('**')
    .map((part, i) => ({ text: part, bold: i % 2 === 1 }))
    .filter((p) => p.text.length > 0);

/* --------------------------------------------------------- kept on the device */

/** Long enough for a sentence or two, and small enough for the phone's secure storage. */
export const RITUAL_INPUT_MAX = 400;
/** A kept writing box is for "the next morning", so it is dropped after two days. */
const KEEP_MS = 48 * 60 * 60 * 1000;

export type RitualKept = {
  seenWhy: boolean;
  /** Toggles to start with (`remember`). */
  toggles: string[];
  /** Choices to start with (`remember`), by the choice's id. */
  chosen: Record<string, string>;
  /** Words a later screen fills in again, by the box they were written in. */
  written: Record<string, { text: string; at: number }>;
  /** What they chose for today, and the day it was. Gone the next day. */
  today: { day: string; answers: RitualAnswers } | null;
};

export const emptyRitualKept = (): RitualKept => ({
  seenWhy: false,
  toggles: [],
  chosen: {},
  written: {},
  today: null,
});

/** The choices kept until midnight, and the boxes used instead of them. */
const todayIds = (ritual: Ritual): string[] =>
  ritual.screens
    .flatMap((s) => s.blocks)
    .flatMap((b) => (b.type === 'choice' && b.today ? [b.id, ...(b.own ? [b.own] : [])] : []));

/** What to keep as soon as they choose or write today's word, or `null` when nothing changed. */
export function keepToday(
  ritual: Ritual,
  answers: RitualAnswers,
  kept: RitualKept,
  now: Date,
): RitualKept | null {
  const ids = todayIds(ritual);
  const before = kept.today?.day === localDay(now) ? kept.today.answers : {};
  if (ids.every((x) => (answers[x] ?? '') === (before[x] ?? ''))) return null;
  const today = Object.fromEntries(ids.flatMap((x) => (answers[x] ? [[x, answers[x]]] : [])));
  return { ...kept, today: { day: localDay(now), answers: today } };
}

/** What was kept, checked against the ritual as it is now, with anything out of date dropped. */
export function parseRitualKept(raw: unknown, ritual: Ritual, now: number): RitualKept {
  const r = record(raw);
  const kept = emptyRitualKept();
  if (!r) return kept;
  kept.seenWhy = r.seenWhy === true;
  const blocks = ritual.screens.flatMap((s) => s.blocks);
  const toggles = Array.isArray(r.toggles) ? r.toggles : [];
  for (const b of blocks) {
    if (b.type === 'toggle' && b.remember && toggles.includes(b.id)) kept.toggles.push(b.id);
    if (b.type === 'choice' && b.remember) {
      const option = b.options.find((o) => o.id === record(r.chosen)?.[b.id]);
      if (option) kept.chosen[b.id] = option.id;
    }
    if (b.type !== 'input' || !b.prefillFrom) continue;
    const w = record(record(r.written)?.[b.prefillFrom]);
    const text = str(w?.text, RITUAL_INPUT_MAX);
    const at = typeof w?.at === 'number' ? w.at : 0;
    if (text && at <= now && now - at < KEEP_MS) kept.written[b.prefillFrom] = { text, at };
  }
  const today = record(r.today);
  const chosen = record(today?.answers);
  if (chosen && today?.day === localDay(new Date(now))) {
    const answers = Object.fromEntries(
      todayIds(ritual).flatMap((x) => {
        const value = str(chosen[x], RITUAL_INPUT_MAX);
        return value ? [[x, value]] : [];
      }),
    );
    kept.today = { day: today.day, answers };
  }
  return kept;
}

/** The answers a visit starts with: nothing chosen, apart from what they asked to be remembered. */
export function ritualStartingAnswers(
  ritual: Ritual,
  kept: RitualKept,
  now: Date = new Date(),
): RitualAnswers {
  const answers: RitualAnswers = kept.today?.day === localDay(now) ? { ...kept.today.answers } : {};
  for (const toggle of kept.toggles) answers[toggle] = 'on';
  Object.assign(answers, kept.chosen);
  for (const b of ritual.screens.flatMap((s) => s.blocks)) {
    if (b.type === 'input' && b.prefillFrom && kept.written[b.prefillFrom]) {
      answers[b.id] = kept.written[b.prefillFrom]!.text;
    }
  }
  return answers;
}

/**
 * What to keep after leaving a screen: remembered toggles and choices, and the words a later screen fills in.
 * Emptying either box deletes them.
 */
export function keepFromScreen(
  ritual: Ritual,
  screen: RitualScreen,
  answers: RitualAnswers,
  kept: RitualKept,
  now: number,
): RitualKept {
  const sources = new Set(
    ritual.screens
      .flatMap((s) => s.blocks)
      .flatMap((b) => (b.type === 'input' && b.prefillFrom ? [b.prefillFrom] : [])),
  );
  const next: RitualKept = { ...kept, toggles: [...kept.toggles], written: { ...kept.written } };
  for (const b of screen.blocks) {
    if (b.type === 'toggle' && b.remember) {
      next.toggles = next.toggles.filter((t) => t !== b.id);
      if (answers[b.id]) next.toggles.push(b.id);
    }
    if (b.type === 'choice' && b.remember && answers[b.id]) {
      next.chosen = { ...next.chosen, [b.id]: answers[b.id]! };
    }
    if (b.type !== 'input') continue;
    const text = answers[b.id]?.trim() ?? '';
    if (sources.has(b.id)) {
      if (text) next.written[b.id] = { text, at: now };
      else delete next.written[b.id];
    } else if (b.prefillFrom && next.written[b.prefillFrom]) {
      if (text) next.written[b.prefillFrom] = { ...next.written[b.prefillFrom]!, text };
      else delete next.written[b.prefillFrom];
    }
  }
  return next;
}
