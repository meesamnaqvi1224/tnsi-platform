/**
 * Rituals: guided exercises drawn screen by screen from Caroline's "Rituals for App Developer"
 * (Dec 2026). All of a ritual's wording is content (`ritual` on the Sanity `guidedExercise`), made of
 * a few kinds of block, so changing words or adding a ritual needs no code. What every ritual shares
 * (the button names, the order of the screens, when an answer changes the words) is here, used by the
 * website and the app. The reminder rules are in ./ritual-reminders.
 *
 * Privacy: what a member chooses and writes stays in memory and is gone when they leave the ritual.
 * The only thing kept on their own device is a writing box that a later screen fills in again
 * (`prefillFrom`), and the choices marked `remember`. Neither is ever sent anywhere.
 */
import { parseRitualReminders, type RitualReminders } from './ritual-reminders';

/** The words every ritual shares, exactly as on Caroline's screens. */
export const RITUAL_TEXT = {
  back: 'Back',
  pause: 'Pause',
  stepOf: (n: number, total: number) => `Step ${n} of ${total}`,
  whyThisHelps: 'Why this helps',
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
  },
} as const;

export type RitualOption = { id: string; label: string; message: string | null };

/**
 * One piece of a screen. `when` shows it only for some answers: `fit=too-big`, `fit!=too-big`, or
 * `fit=` for "nothing chosen yet". A switched-on toggle has the value `on`.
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
  | { type: 'points'; text: string; lines: string[] }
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
    }
  | {
      type: 'counts';
      items: { label: string; number: string; note: string; when: string | null }[];
    }
  /** Shows back what was written in these boxes, leaving out the empty ones. */
  | { type: 'answers'; ids: string[] }
);

export type RitualRole =
  'why' | 'step' | 'finish' | 'quick' | 'look-back' | 'look-back-end' | 'pause';

export type RitualScreen = {
  id: string;
  role: RitualRole;
  /** Steps only: which numbered step this screen belongs to. */
  step: number | null;
  eyebrow: string;
  heading: string;
  blocks: RitualBlock[];
  /** The small line above the button. */
  note: string | null;
  /** The main button's words, where they differ from screen to screen. */
  next: string | null;
  /** The second button's words. */
  second: string | null;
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
  short: string;
  lookBack: string;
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
const WHEN = /^([a-z0-9-]{1,40})(!?=)([a-z0-9-]{0,40})$/;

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
    : typeof v === 'string' && WHEN.test(v)
      ? v
      : undefined;

function parseOption(v: unknown): RitualOption | null {
  const o = record(v);
  const optionId = id(o?.id);
  const label = str(o?.label, 80);
  return o && optionId && label ? { id: optionId, label, message: str(o.message) } : null;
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
      return text ? { type: b.type, when, text } : null;
    case 'quote':
      return lines ? { type: 'quote', when, lines } : null;
    case 'points':
      return text && lines ? { type: 'points', when, text, lines } : null;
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
];

function parseScreen(v: unknown): RitualScreen | null {
  const s = record(v);
  const screenId = id(s?.id);
  const role = ROLES.find((r) => r === s?.role);
  const eyebrow = str(s?.eyebrow, 80);
  const heading = str(s?.heading, 200);
  const blocks = some(all(s?.blocks, parseBlock));
  if (!s || !screenId || !role || !eyebrow || !heading || !blocks) return null;
  const step = typeof s.step === 'number' && Number.isInteger(s.step) && s.step > 0 ? s.step : null;
  if (role === 'step' && step === null) return null;
  const shade = typeof s.shade === 'number' && RITUAL_SHADES[s.shade] ? s.shade : 0;
  return {
    id: screenId,
    role,
    step,
    eyebrow,
    heading,
    blocks,
    note: str(s.note, 300),
    next: str(s.next, 60),
    second: str(s.second, 60),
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
  if (!eyebrow || !tagline || !useWhen || !intro || !begin || !short || !lookBack) return null;
  if (!outline || !screens || !reminders) return null;

  // Every kind of screen once, any number of steps in order, and names that are not used twice.
  if (new Set(screens.map((s) => s.id)).size !== screens.length) return null;
  for (const role of ROLES) {
    const n = screens.filter((s) => s.role === role).length;
    if (role === 'step' ? n === 0 : n !== 1) return null;
  }
  const steps = screens.filter((s) => s.role === 'step').map((s) => s.step!);
  if (steps.some((n, i) => n > outline.length || (i > 0 && n < steps[i - 1]!))) return null;

  // An answer named in a `when`, a quote or an "answers" box must exist, or words would go missing.
  const blocks = screens.flatMap((s) => s.blocks);
  const known = new Set(blocks.flatMap((b) => ('id' in b ? [b.id] : [])));
  const inputs = new Set(blocks.flatMap((b) => (b.type === 'input' ? [b.id] : [])));
  for (const b of blocks) {
    const whens = [b.when, ...(b.type === 'counts' ? b.items.map((i) => i.when) : [])];
    if (whens.some((w) => w !== null && !known.has(WHEN.exec(w)![1]!))) return null;
    if (b.type === 'answers' && !b.ids.every((x) => inputs.has(x))) return null;
    if (b.type === 'input' && b.prefillFrom && !inputs.has(b.prefillFrom)) return null;
    if (b.type === 'toggle' && b.clearedBy && !known.has(b.clearedBy)) return null;
  }
  return { eyebrow, tagline, useWhen, intro, outline, begin, short, lookBack, screens, reminders };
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

export type RitualButton = { label: string; to: RitualPlace | 'begin' | 'resume' };

/** The buttons under a screen. The website cannot send reminders, so it never offers them. */
export function ritualButtons(
  ritual: Ritual,
  screen: RitualScreen,
  answers: RitualAnswers,
  canRemind: boolean,
): { main: RitualButton | null; second: RitualButton | null; canStop: boolean } {
  const T = RITUAL_TEXT;
  const to = placeAfter(ritual, screen);
  const button = (label: string, target: RitualButton['to'] = to) => ({ label, to: target });
  const none = { second: null, canStop: false };
  switch (screen.role) {
    case 'why':
      return { ...none, main: button(screen.next ?? T.next) };
    case 'step': {
      const last = ritualSteps(ritual).at(-1) === screen;
      const main = button(screen.next ?? (last ? T.finish : T.next));
      // "Once was enough today" goes on to the same place as Next.
      return { ...none, main, second: screen.second ? button(screen.second) : null };
    }
    case 'finish': {
      const done = button(screen.second ?? T.done, 'start');
      return canRemind
        ? { ...none, main: button(T.setReminders), second: done }
        : { ...none, main: done };
    }
    case 'quick':
      return {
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
): RitualVisit => ({
  place,
  history: place === 'start' ? [] : ['start'],
  paused: false,
  answers: ritualStartingAnswers(ritual, kept),
});

export const moveTo = (visit: RitualVisit, place: RitualPlace): RitualVisit => ({
  ...visit,
  place,
  history: [...visit.history, visit.place],
  paused: false,
});

/** Back closes Pause first. From the first screen there is nowhere to go: `null` leaves the ritual. */
export function backFrom(visit: RitualVisit): RitualVisit | null {
  if (visit.paused) return { ...visit, paused: false };
  const place = visit.history.at(-1);
  return place === undefined ? null : { ...visit, place, history: visit.history.slice(0, -1) };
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
  if (open === 'quick' || open === 'look-back') return ritualScreen(ritual, open).id;
  return 'start';
}

export function isShown(when: string | null, answers: RitualAnswers): boolean {
  const m = when ? WHEN.exec(when) : null;
  if (!m) return true;
  const matches = (answers[m[1]!] ?? '') === m[3]!;
  return m[2] === '=' ? matches : !matches;
}

/** The look-back shows "Finish" only once they have chosen; every other screen always goes on. */
export const canFinishLookBack = (screen: RitualScreen, answers: RitualAnswers): boolean =>
  screen.blocks.some((b) => b.type === 'choice' && !!answers[b.id]);

/** Chooses an option, switching off any toggle that starts again with each new choice. */
export function chooseOption(
  screen: RitualScreen,
  answers: RitualAnswers,
  choiceId: string,
  optionId: string,
): RitualAnswers {
  const next = { ...answers, [choiceId]: optionId };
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
  const chosen = block.options.find((o) => o.id === answers[block.id]);
  return chosen ? chosen.message : block.start;
};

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
  /** Words a later screen fills in again, by the box they were written in. */
  written: Record<string, { text: string; at: number }>;
};

export const emptyRitualKept = (): RitualKept => ({ seenWhy: false, toggles: [], written: {} });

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
    if (b.type !== 'input' || !b.prefillFrom) continue;
    const w = record(record(r.written)?.[b.prefillFrom]);
    const text = str(w?.text, RITUAL_INPUT_MAX);
    const at = typeof w?.at === 'number' ? w.at : 0;
    if (text && at <= now && now - at < KEEP_MS) kept.written[b.prefillFrom] = { text, at };
  }
  return kept;
}

/** The answers a visit starts with: nothing chosen, apart from what they asked to be remembered. */
export function ritualStartingAnswers(ritual: Ritual, kept: RitualKept): RitualAnswers {
  const answers: RitualAnswers = {};
  for (const toggle of kept.toggles) answers[toggle] = 'on';
  for (const b of ritual.screens.flatMap((s) => s.blocks)) {
    if (b.type === 'input' && b.prefillFrom && kept.written[b.prefillFrom]) {
      answers[b.id] = kept.written[b.prefillFrom]!.text;
    }
  }
  return answers;
}

/**
 * What to keep after leaving a screen: remembered toggles, and the words a later screen fills in.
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
