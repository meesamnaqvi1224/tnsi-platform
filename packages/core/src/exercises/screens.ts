/**
 * The screen-by-screen design for reflection tools, from Caroline's mock-ups (Reflection Tools - Full
 * Detail, Dec 2026): a start screen that lists the steps, numbered step screens built from a few
 * reusable blocks ("Move." and breath cues, choice chips, written answers, reassurance cards), an
 * optional shorter path and 30-second version, a summary card with Save and Share, and a "Last time"
 * follow-up the next time the tool is opened.
 *
 * It is optional content on a `guidedExercise` (`design`). A tool without it keeps the simple
 * step-by-step screen, and the website keeps that simple screen for every tool until it gets this
 * design too. Like the rest of the exercise, everything is validated here and a malformed design is
 * dropped (the simple screen is shown) rather than half-drawn.
 *
 * Privacy is unchanged: answers stay in memory unless the member saves the card to their journal. The
 * follow-up uses only what was saved, kept on the member's own device.
 */
import type { ExerciseAnswer, ExerciseAnswers } from './exercise';

/** Fixed wording on every tool in this design, from the mock-ups. One place for both apps. */
export const REFLECTION_SCREEN_TEXT = {
  back: 'Back',
  begin: 'Begin',
  next: 'Next',
  pause: 'Pause',
  done: 'Done',
  continue: 'Continue',
  stepOf: (n: number, total: number) => `Step ${n} of ${total}`,
  private: 'Private to you. You can pause at any point.',
  whenToUse: 'When to use it',
  tooMuch: 'Too much? Stop here, with your eyes open.',
  shownNextTime: 'Shown next time',
  whyThisWorks: 'Why this works',
  goodNextStep: 'A good next step',
  shareWith: 'Who could you share this with?',
  shareOptions: [
    { id: 'practitioner', label: 'My practitioner' },
    { id: 'someone', label: 'Someone I trust' },
    { id: 'community', label: 'The TNSI community' },
    { id: 'me', label: 'Just me for now' },
  ],
  save: 'Save to My patterns',
  saving: 'Saving…',
  saved: 'Saved to My patterns.',
  saveFailed: 'We could not save this just now. Your answers are still here, so you can try again.',
  share: 'Share it',
  pauseScreen: {
    eyebrow: 'Pause',
    heading: 'Let’s slow down for a moment.',
    sub: 'Nothing else needs doing right now.',
    breath: 'In through your nose. Out slowly through your mouth.',
    body: 'Feel your feet on the ground. Look around and name three things you can see. Stay as long as you need.',
    support: 'If you feel unsafe, reach out to someone you trust or to your practitioner.',
    resume: 'I’m ready to carry on',
    stop: 'Stop for today',
  },
} as const;

export type ScreenOption = {
  id: string;
  label: string;
  /** The word used when the answer is put into a sentence, e.g. "bracing" for "Bracing: tight shoulders…". */
  short: string | null;
  /** A smaller second line under the label, e.g. "I can take on what’s being asked". */
  hint: string | null;
  /** Choosing this option sends Next to another screen (e.g. "Very on edge" to the shorter version). */
  goto: string | null;
  /**
   * "Write my own": the id of a written answer on the same screen. That box is only shown while this
   * option is chosen, and what is written there is used wherever the option's words would be.
   */
  own: string | null;
  /** Not a thing in itself, e.g. "Nothing I notice": left out of counts and lists of what they chose. */
  filler: boolean;
  /** Its words on the card, when they differ. If any option has one, those without are left off. */
  card: string | null;
};

export type ScreenBlock =
  | { type: 'cue'; icon: 'breath' | 'move'; lead: string | null; text: string }
  | {
      type: 'choice';
      id: string;
      label: string | null;
      options: ScreenOption[];
      multiple: boolean;
      /** row: one line of small chips; grid: two columns; list: full-width rows; scale: a 1-to-10 rating on one line. */
      layout: 'row' | 'grid' | 'list' | 'scale';
      /** The names saved on this device from Protective Pattern Mapping come first (see `withMaps`). */
      fromMap: boolean;
      /** What the chosen map lists as its costs is ticked in advance (see `prefillFromMap`). */
      costsFromMap: boolean;
    }
  | {
      type: 'text';
      id: string;
      /** May use an answer, "When I feel {protector}, I’ll…", with `labelFallback` until it is given. */
      label: string | null;
      labelFallback: string | null;
      placeholder: string | null;
      multiline: boolean;
    }
  /** `heading`: a question in the middle of a screen, set like a heading rather than small print. */
  | { type: 'note'; text: string; heading: boolean }
  /**
   * A bordered card: a serif line and a smaller line under it. The title may use {answer} tokens; when
   * they are not given the `fallback` is shown, or without one the whole card is left out.
   * `ifLower`: only shown when the first rating is lower than the second ("From 7 to 6.").
   */
  | {
      type: 'card';
      title: string;
      body: string | null;
      fallback: string | null;
      ifLower: [string, string] | null;
    }
  /**
   * One line per thing the member listed earlier (`from`: written or chosen answers), each with a
   * button per group, e.g. Today / Later / Not mine. A group's id can be used as an {answer} token.
   */
  | {
      type: 'sort';
      id: string;
      from: string[];
      groups: { id: string; label: string }[];
      /** Instead: the whole list under each group, and a thing can be in more than one of them. */
      byGroup: boolean;
    }
  /** Choose one of the things put under a sort group. `none` is an extra choice, e.g. "Nothing today." */
  | { type: 'pick'; id: string; label: string | null; from: string; none: string | null }
  /**
   * What they sorted, in side-by-side boxes, e.g. "I keep" and "I set down". A box can hold more than
   * one group; `suffix` follows each item of that group, e.g. "(shared)".
   */
  | { type: 'boxes'; boxes: SortBox[] }
  /** Everything they chose in earlier answers, counted: "You noticed {n} signals". */
  | { type: 'recap'; from: string[]; one: string; many: string }
  /** Choose one of their own saved answers, e.g. "Your calm cues" in a quick version. */
  | { type: 'answers'; id: string; label: string | null; from: string[] }
  /** A quiet countdown, e.g. 1:00, with a line under it. Nothing happens when it reaches zero. */
  | { type: 'timer'; seconds: number; body: string | null };

export type SortBox = { label: string; groups: { from: string; suffix: string | null }[] };

export type ReflectionScreen = {
  id: string;
  eyebrow: string | null;
  heading: string;
  blocks: ScreenBlock[];
  /** The step's line on the start screen. Only numbered (main) screens have one. */
  outlineTitle: string | null;
  outlineHint: string | null;
  /** A numbered step of the main path. Side screens (the shorter version) are not counted. */
  counted: boolean;
  /** Shown in the header instead of "Step n of N" on a side screen, e.g. "Shorter version". */
  headerLabel: string | null;
  /**
   * Where Next goes from a side screen (a main screen just goes to the following one).
   * `'start'` goes back to the start screen, for a "Finish for today" button.
   */
  next: string | null;
  nextLabel: string | null;
  /**
   * Shown instead of `heading` when the heading uses an answer that is not given, e.g. heading
   * "What has {protector} done for you?" with fallback "What has your protector done for you?".
   */
  headingFallback: string | null;
  secondary: { label: string; goto: string } | null;
  /** Shown instead of "Too much? Stop here": a link that goes on to the next step. */
  skipLabel: string | null;
};

export type ReflectionCard = {
  /** The eyebrow, closing line and row labels may use {answer} tokens, each with a plain fallback. */
  eyebrow: string;
  eyebrowFallback: string | null;
  /** The quote at the top of the card, with {answer} tokens; `quoteFallback` when a token is unanswered. */
  quote: string | null;
  quoteFallback: string | null;
  /** `fallbacks`: used in order when an answer in `value` was not given. */
  rows: {
    label: string;
    labelFallback: string | null;
    value: string;
    fallbacks: string[];
    /** Side by side with its neighbours: two or three to a line. */
    width: 'half' | 'third' | null;
  }[];
  closingLine: string | null;
  closingLineFallback: string | null;
  /** Tools drawn with a single share button and no "Who could you share this with?". */
  shareLabel: string | null;
  /** The last main screen's button, e.g. "See my alarm check". */
  buttonLabel: string;
  nextStep: { label: string; slug: string } | null;
};

export type ReflectionDesign = {
  start: {
    /** e.g. "Safety · Reflection tool". */
    eyebrow: string | null;
    tagline: string;
    whenToUse: string;
    meta: string | null;
    quickLink: string | null;
    /** Instead of "Private to you. You can pause at any point." */
    privateLine: string | null;
  };
  /** The breath card at the top of step 1. */
  opener: string | null;
  screens: ReflectionScreen[];
  quick: {
    headerLabel: string | null;
    eyebrow: string | null;
    heading: string;
    /** May use answers saved last time; `fallbackItems` has the plain wording, line for line. */
    items: string[];
    fallbackItems: string[];
    blocks: ScreenBlock[];
  } | null;
  card: ReflectionCard;
  followUp: {
    eyebrow: string;
    /** May use the saved answers' tokens, e.g. "You planned to try it: {moment|lowerfirst}." */
    heading: string;
    blocks: ScreenBlock[];
    /** The saved answers it needs; it is only shown when all of them were saved. */
    requires: string[];
  } | null;
  /** This tool makes a map other tools can start from: which answers hold its name, need and costs. */
  map: { name: string; needed: string | null; costs: string | null } | null;
};

/* ------------------------------------------------------------------ parsing */

const rec = (v: unknown): Record<string, unknown> | null =>
  v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;

function str(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  const t = v.trim();
  return t.length > 0 && t.length <= max ? t : null;
}

const ID = /^[A-Za-z0-9_-]{1,64}$/;
const id = (v: unknown): string | null => (typeof v === 'string' && ID.test(v) ? v : null);
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Sanity stores each block as its own object type; the apps use a plain `type`. */
const BLOCK_TYPES: Record<string, ScreenBlock['type']> = {
  reflectionCue: 'cue',
  reflectionChoice: 'choice',
  reflectionText: 'text',
  reflectionNote: 'note',
  reflectionCard: 'card',
  reflectionSort: 'sort',
  reflectionPick: 'pick',
  reflectionBoxes: 'boxes',
  reflectionRecap: 'recap',
  reflectionAnswers: 'answers',
  reflectionTimer: 'timer',
};

const ids = (v: unknown): string[] | null => {
  if (!Array.isArray(v) || v.length === 0) return null;
  const list = v.map(id);
  return list.every((x): x is string => !!x) ? list : null;
};

/** A line that uses an answer needs a plain line to show until the answer is given. */
const needsFallback = (text: string | null, fallback: string | null): boolean =>
  !!text && hasTokens(text) && (!fallback || hasTokens(fallback));

function parseBlock(raw: unknown): ScreenBlock | null {
  const b = rec(raw);
  if (!b) return null;
  const type = BLOCK_TYPES[String(b._type ?? '')] ?? (b.type as ScreenBlock['type'] | undefined);
  switch (type) {
    case 'cue': {
      const text = str(b.text, 600);
      return text
        ? { type, icon: b.icon === 'move' ? 'move' : 'breath', lead: str(b.lead, 40), text }
        : null;
    }
    case 'choice': {
      const blockId = id(b.id);
      if (!blockId || !Array.isArray(b.options)) return null;
      const options: ScreenOption[] = [];
      for (const rawOption of b.options) {
        const o = rec(rawOption);
        const optionId = o ? id(o.id) : null;
        const label = o ? str(o.label, 160) : null;
        if (!optionId || !label || options.some((x) => x.id === optionId)) return null;
        options.push({
          id: optionId,
          label,
          short: str(o?.short, 80),
          hint: str(o?.hint, 120),
          goto: id(o?.goto),
          own: id(o?.own),
          filler: o?.filler === true,
          card: str(o?.card, 160),
        });
      }
      const fromMap = b.fromMap === true;
      if (options.length < (fromMap ? 1 : 2) || options.length > 12) return null;
      const layout =
        b.layout === 'row' || b.layout === 'list' || b.layout === 'scale' ? b.layout : 'grid';
      return {
        type,
        id: blockId,
        label: str(b.label, 120),
        options,
        multiple: b.multiple === true,
        layout,
        fromMap,
        costsFromMap: b.costsFromMap === true,
      };
    }
    case 'text': {
      const blockId = id(b.id);
      const label = str(b.label, 160);
      const labelFallback = str(b.labelFallback, 160);
      if (needsFallback(label, labelFallback)) return null;
      return blockId
        ? {
            type,
            id: blockId,
            label,
            labelFallback,
            placeholder: str(b.placeholder, 200),
            multiline: b.multiline === true,
          }
        : null;
    }
    case 'note': {
      const text = str(b.text, 600);
      return text ? { type, text, heading: b.heading === true } : null;
    }
    case 'card': {
      const title = str(b.title, 300);
      const pair = b.ifLower === undefined || b.ifLower === null ? null : ids(b.ifLower);
      if (!title || (b.ifLower && pair?.length !== 2)) return null;
      return {
        type,
        title,
        body: str(b.body, 600),
        fallback: str(b.fallback, 300),
        ifLower: pair ? [pair[0]!, pair[1]!] : null,
      };
    }
    case 'sort': {
      const blockId = id(b.id);
      const from = (Array.isArray(b.from) ? b.from : []).map(id);
      const groups = (Array.isArray(b.groups) ? b.groups : []).map((g) => ({
        id: id(rec(g)?.id),
        label: str(rec(g)?.label, 40),
      }));
      if (!blockId || from.length === 0 || groups.length < 2 || groups.length > 4) return null;
      if (from.some((x) => !x) || groups.some((g) => !g.id || !g.label)) return null;
      return {
        type,
        id: blockId,
        from: from as string[],
        groups: groups as { id: string; label: string }[],
        byGroup: b.byGroup === true,
      };
    }
    case 'boxes': {
      const boxes = (Array.isArray(b.boxes) ? b.boxes : []).map((x) => {
        const groups = rec(x)?.groups;
        return {
          label: str(rec(x)?.label, 40),
          groups: (Array.isArray(groups) ? groups : []).map((g) => ({
            from: id(rec(g)?.from),
            suffix: str(rec(g)?.suffix, 40),
          })),
        };
      });
      if (boxes.length < 1 || boxes.length > 3) return null;
      if (boxes.some((x) => !x.label || x.groups.length === 0 || x.groups.some((g) => !g.from)))
        return null;
      return { type, boxes: boxes as SortBox[] };
    }
    case 'pick': {
      const blockId = id(b.id);
      const from = id(b.from);
      return blockId && from
        ? { type, id: blockId, label: str(b.label, 160), from, none: str(b.none, 160) }
        : null;
    }
    case 'recap': {
      const from = ids(b.from);
      const one = str(b.one, 80);
      const many = str(b.many, 80);
      return from && one && many ? { type, from, one, many } : null;
    }
    case 'answers': {
      const blockId = id(b.id);
      const from = ids(b.from);
      return blockId && from ? { type, id: blockId, label: str(b.label, 160), from } : null;
    }
    case 'timer': {
      const seconds = typeof b.seconds === 'number' ? b.seconds : 0;
      if (!Number.isInteger(seconds) || seconds < 5 || seconds > 600) return null;
      return { type, seconds, body: str(b.body, 600) };
    }
    default:
      return null;
  }
}

function parseBlocks(raw: unknown): ScreenBlock[] | null {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw) || raw.length > 12) return null;
  const blocks: ScreenBlock[] = [];
  for (const r of raw) {
    const block = parseBlock(r);
    if (!block) return null;
    blocks.push(block);
  }
  return blocks;
}

/** Answer ids used by blocks, so two inputs can never share one. */
function inputIds(blocks: ScreenBlock[]): string[] {
  return blocks.flatMap((b) =>
    b.type === 'choice' ||
    b.type === 'text' ||
    b.type === 'sort' ||
    b.type === 'pick' ||
    b.type === 'answers'
      ? [b.id]
      : [],
  );
}

/**
 * The design of a reflection tool, or `null` when it is missing or anything in it is malformed: the
 * app then shows the simple screen, never a half-built one.
 */
/** A screen's `next` that returns to the start screen instead of another screen. */
export const START = 'start';

export function parseReflectionDesign(raw: unknown): ReflectionDesign | null {
  const d = rec(raw);
  if (!d) return null;

  const s = rec(d.start);
  const tagline = s ? str(s.tagline, 300) : null;
  const whenToUse = s ? str(s.whenToUse, 600) : null;
  if (!s || !tagline || !whenToUse) return null;

  if (!Array.isArray(d.screens) || d.screens.length === 0 || d.screens.length > 20) return null;
  const screens: ReflectionScreen[] = [];
  for (const rawScreen of d.screens) {
    const r = rec(rawScreen);
    const screenId = r ? id(r.id) : null;
    const heading = r ? str(r.heading, 300) : null;
    const blocks = r ? parseBlocks(r.blocks) : null;
    if (!r || !screenId || !heading || !blocks || screens.some((x) => x.id === screenId))
      return null;
    const headingFallback = r ? str(r.headingFallback, 300) : null;
    if (heading && hasTokens(heading) && (!headingFallback || hasTokens(headingFallback)))
      return null;
    const sec = rec(r.secondary);
    const secLabel = sec ? str(sec.label, 60) : null;
    const secGoto = sec ? id(sec.goto) : null;
    screens.push({
      id: screenId,
      eyebrow: str(r.eyebrow, 60),
      heading,
      blocks,
      outlineTitle: str(r.outlineTitle, 60),
      outlineHint: str(r.outlineHint, 120),
      counted: r.counted !== false,
      headerLabel: str(r.headerLabel, 40),
      next: id(r.next),
      nextLabel: str(r.nextLabel, 40),
      headingFallback,
      secondary: secLabel && secGoto ? { label: secLabel, goto: secGoto } : null,
      skipLabel: str(r.skipLabel, 80),
    });
  }
  if (!screens.some((x) => x.counted)) return null;

  // Every answer id is used once across the whole tool, and every jump lands on a real screen.
  const allIds = screens.flatMap((x) => inputIds(x.blocks));
  const everyBlock = screens.flatMap((x) => x.blocks);
  const groupIds = everyBlock.flatMap((b) => (b.type === 'sort' ? b.groups.map((g) => g.id) : []));
  if (new Set([...allIds, ...groupIds]).size !== allIds.length + groupIds.length) return null;

  // A sort reads answers that exist, a pick reads a group that exists, and "Write my own" opens a
  // written answer on its own screen.
  const listable = new Set(
    everyBlock.flatMap((b) => (b.type === 'choice' || b.type === 'text' ? [b.id] : [])),
  );
  for (const b of everyBlock) {
    if (b.type === 'sort' && b.from.some((x) => !listable.has(x))) return null;
    if (b.type === 'pick' && !groupIds.includes(b.from)) return null;
    if ((b.type === 'recap' || b.type === 'answers') && b.from.some((x) => !listable.has(x)))
      return null;
    if (b.type === 'card' && b.ifLower?.some((x) => !listable.has(x))) return null;
    if (b.type === 'boxes' && b.boxes.some((x) => x.groups.some((g) => !groupIds.includes(g.from))))
      return null;
  }
  for (const screen of screens) {
    const texts = screen.blocks.flatMap((b) => (b.type === 'text' ? [b.id] : []));
    for (const b of screen.blocks) {
      if (b.type === 'choice' && b.options.some((o) => o.own && !texts.includes(o.own)))
        return null;
    }
  }
  if (screens.some((x) => x.id === START)) return null;
  const known = new Set(screens.map((x) => x.id));
  for (const screen of screens) {
    if (screen.next && screen.next !== START && !known.has(screen.next)) return null;
    if (screen.secondary && !known.has(screen.secondary.goto)) return null;
    if (!screen.counted && !screen.next) return null;
    for (const b of screen.blocks) {
      if (b.type === 'choice' && b.options.some((o) => o.goto && !known.has(o.goto))) return null;
    }
  }

  const c = rec(d.card);
  const cardEyebrow = c ? str(c.eyebrow, 60) : null;
  const eyebrowFallback = c ? str(c.eyebrowFallback, 60) : null;
  const closingLine = c ? str(c.closingLine, 300) : null;
  const closingLineFallback = c ? str(c.closingLineFallback, 300) : null;
  const quote = c ? str(c.quote, 300) : null;
  const quoteFallback = c ? (str(c.quoteFallback, 300) ?? quote) : null;
  const buttonLabel = c ? str(c.buttonLabel, 40) : null;
  if (!c || !cardEyebrow || !buttonLabel) return null;
  if (needsFallback(cardEyebrow, eyebrowFallback)) return null;
  if (needsFallback(closingLine, closingLineFallback)) return null;
  const rows: ReflectionCard['rows'] = [];
  for (const rawRow of Array.isArray(c.rows) ? c.rows.slice(0, 8) : []) {
    const row = rec(rawRow);
    const label = row ? str(row.label, 60) : null;
    const value = row ? str(row.value, 300) : null;
    const labelFallback = row ? str(row.labelFallback, 60) : null;
    if (!label || !value || needsFallback(label, labelFallback)) return null;
    const fallbacks = (Array.isArray(row?.fallbacks) ? row.fallbacks : [])
      .map((x) => str(x, 300))
      .filter((x): x is string => !!x);
    const width = row?.width === 'half' || row?.width === 'third' ? row.width : null;
    rows.push({ label, labelFallback, value, fallbacks, width });
  }
  // A card without a quote is drawn from its rows alone.
  if (!quote && rows.length === 0) return null;
  const ns = rec(c.nextStep);
  const nsLabel = ns ? str(ns.label, 120) : null;
  const nsSlug = ns && typeof ns.slug === 'string' && SLUG.test(ns.slug) ? ns.slug : null;

  let quick: ReflectionDesign['quick'] = null;
  const q = rec(d.quick);
  if (q) {
    const heading = str(q.heading, 300);
    const blocks = parseBlocks(q.blocks);
    const lines = (v: unknown) =>
      (Array.isArray(v) ? v : [])
        .map((x) => str(x, 300))
        .filter((x): x is string => !!x)
        .slice(0, 6);
    const items = lines(q.items);
    const fallbackItems = lines(q.fallbackItems);
    if (!heading || !blocks) return null;
    if (items.some((x, i) => needsFallback(x, fallbackItems[i] ?? null))) return null;
    if (blocks.some((b) => b.type === 'answers' && b.from.some((x) => !listable.has(x))))
      return null;
    quick = {
      headerLabel: str(q.headerLabel, 40),
      eyebrow: str(q.eyebrow, 60),
      heading,
      items,
      fallbackItems,
      blocks,
    };
  }

  let followUp: ReflectionDesign['followUp'] = null;
  const f = rec(d.followUp);
  if (f) {
    const eyebrow = str(f.eyebrow, 60);
    const heading = str(f.heading, 300);
    const blocks = parseBlocks(f.blocks);
    const requires = (Array.isArray(f.requires) ? f.requires : [])
      .map(id)
      .filter((x): x is string => !!x);
    if (!eyebrow || !heading || !blocks || requires.length === 0) return null;
    if (requires.some((r) => !allIds.includes(r))) return null;
    followUp = { eyebrow, heading, blocks, requires };
  }

  let map: ReflectionDesign['map'] = null;
  const m = rec(d.map);
  if (m) {
    const name = id(m.name);
    const needed = id(m.needed);
    const costs = id(m.costs);
    if (!name || [name, needed, costs].some((x) => x && !allIds.includes(x))) return null;
    map = { name, needed, costs };
  }

  return {
    start: {
      eyebrow: str(s.eyebrow, 60),
      tagline,
      whenToUse,
      meta: str(s.meta, 120),
      quickLink: quick ? str(s.quickLink, 60) : null,
      privateLine: str(s.privateLine, 120),
    },
    opener: str(d.opener, 400),
    screens,
    quick,
    card: {
      eyebrow: cardEyebrow,
      eyebrowFallback,
      quote,
      quoteFallback,
      rows,
      closingLine,
      closingLineFallback,
      shareLabel: str(c.shareLabel, 40),
      buttonLabel,
      nextStep: nsLabel && nsSlug ? { label: nsLabel, slug: nsSlug } : null,
    },
    followUp,
    map,
  };
}

/* --------------------------------------------------------------- navigation */

/** The numbered screens, in order. */
export function mainScreens(design: ReflectionDesign): ReflectionScreen[] {
  return design.screens.filter((s) => s.counted);
}

/** "Step n of N" for a numbered screen, or `null` for a side screen. */
export function stepPosition(
  design: ReflectionDesign,
  screenId: string,
): { n: number; total: number } | null {
  const main = mainScreens(design);
  const i = main.findIndex((s) => s.id === screenId);
  return i < 0 ? null : { n: i + 1, total: main.length };
}

/**
 * Where Next goes from a screen: a chosen option that jumps elsewhere wins, then a side screen's own
 * `next`, then the following numbered screen. `'card'` means the summary card, and `'start'` (only
 * from a side screen's `next`) the start screen.
 */
export function nextScreenId(
  design: ReflectionDesign,
  screenId: string,
  answers: ExerciseAnswers,
): string | 'card' {
  const screen = design.screens.find((s) => s.id === screenId);
  if (!screen) return 'card';
  for (const b of screen.blocks) {
    if (b.type !== 'choice') continue;
    const a = answers[b.id];
    if (a?.kind !== 'choice') continue;
    const jump = b.options.find((o) => a.optionIds.includes(o.id) && o.goto);
    if (jump?.goto) return jump.goto;
  }
  if (screen.next) return screen.next;
  const main = mainScreens(design);
  const i = main.findIndex((s) => s.id === screenId);
  return i >= 0 && i + 1 < main.length ? main[i + 1]!.id : 'card';
}

/** Chooses an option on a choice block, replacing the previous choice unless several are allowed. */
export function toggleBlockChoice(
  block: Extract<ScreenBlock, { type: 'choice' }>,
  current: ExerciseAnswer | undefined,
  optionId: string,
): ExerciseAnswer {
  const chosen = current?.kind === 'choice' ? current.optionIds : [];
  if (!block.multiple) {
    return { kind: 'choice', optionIds: chosen.includes(optionId) ? [] : [optionId] };
  }
  return {
    kind: 'choice',
    optionIds: chosen.includes(optionId)
      ? chosen.filter((x) => x !== optionId)
      : [...chosen, optionId],
  };
}

/* ------------------------------------------------------------------ sorting */

/** Titles that end in a full stop without ending the sentence. */
const TITLE_END = /(?:^|\s)(?:mr|mrs|ms|dr|st)$/i;

/**
 * The separate things in a written list: one per line, sentence or semicolon ("Reply to Sam. Book the
 * dentist."). When that finds only one, commas are used ("reply to Sam, book the dentist").
 */
export function splitList(text: string): string[] {
  const lines = text
    .split(/[\n;•]+/)
    .map((line) => line.trim().replace(/^(?:[-*–—]\s*|\d+[.)]\s+)/, ''))
    .map((line) =>
      line
        .replace(/([?!])\s+/g, '$1\n')
        .replace(/[.…]+(?:\s+|$)/g, (stop: string, at: number, whole: string) =>
          TITLE_END.test(whole.slice(0, at)) ? stop : '\n',
        ),
    )
    .join('\n');
  let parts = lines.split('\n').filter((p) => p.trim().length > 0);
  if (parts.length === 1) parts = parts[0]!.split(/,\s+(?:and\s+)?/);
  const items: string[] = [];
  for (const part of parts) {
    const item = upperFirst(part.trim().replace(/,$/, ''));
    if (item && !items.some((x) => x.toLowerCase() === item.toLowerCase())) items.push(item);
  }
  return items;
}

type SortBlock = Extract<ScreenBlock, { type: 'sort' }>;

/** The written answers a choice opens with "Write my own", when that option is not chosen. */
export function hiddenTextIds(blocks: ScreenBlock[], answers: ExerciseAnswers): string[] {
  return blocks.flatMap((b) => {
    if (b.type !== 'choice') return [];
    const a = answers[b.id];
    const chosen = a?.kind === 'choice' ? a.optionIds : [];
    return b.options.flatMap((o) => (o.own && !chosen.includes(o.id) ? [o.own] : []));
  });
}

/** What there is to sort: everything the member wrote or chose in the block's `from` answers. */
export function sortItems(
  design: ReflectionDesign,
  block: SortBlock,
  answers: ExerciseAnswers,
): string[] {
  const hidden = hiddenTextIds(allBlocks(design), answers);
  const items: string[] = [];
  const add = (item: string) => {
    if (!items.some((x) => x.toLowerCase() === item.toLowerCase())) items.push(item);
  };
  for (const key of block.from) {
    const a = answers[key];
    if (a?.kind === 'text' && !hidden.includes(key)) splitList(a.text).forEach(add);
    if (a?.kind !== 'choice') continue;
    const choice = allBlocks(design).find((b) => b.type === 'choice' && b.id === key);
    if (choice?.type !== 'choice') continue;
    for (const o of choice.options) if (a.optionIds.includes(o.id) && !o.own) add(o.label);
  }
  return items;
}

/** The items the member put under one group, in list order. Items since removed are left out. */
export function itemsInGroup(
  design: ReflectionDesign,
  groupId: string,
  answers: ExerciseAnswers,
): string[] {
  const block = allBlocks(design).find(
    (b): b is SortBlock => b.type === 'sort' && b.groups.some((g) => g.id === groupId),
  );
  const a = block ? answers[block.id] : undefined;
  if (!block || a?.kind !== 'sort') return [];
  return sortItems(design, block, answers).filter((item) =>
    a.placed.some((p) => p.item === item && p.group === groupId),
  );
}

/** The lines in one box: "My own project", "The team deadline (shared)". */
export function boxItems(
  design: ReflectionDesign,
  box: SortBox,
  answers: ExerciseAnswers,
): string[] {
  return box.groups.flatMap((g) =>
    itemsInGroup(design, g.from, answers).map((item) => (g.suffix ? `${item} ${g.suffix}` : item)),
  );
}

/**
 * Puts one item under a group; the same group again takes it out. It moves from any other group,
 * unless a thing can be in several (`keepOthers`: "Some things are both").
 */
export function placeItem(
  current: ExerciseAnswer | undefined,
  item: string,
  group: string,
  keepOthers = false,
): ExerciseAnswer {
  const placed = current?.kind === 'sort' ? current.placed : [];
  const same = placed.some((p) => p.item === item && p.group === group);
  const others = placed.filter((p) => p.item !== item || (keepOthers && p.group !== group));
  return { kind: 'sort', placed: same ? others : [...others, { item, group }] };
}

/* ---------------------------------------------------------------- templates */

function allBlocks(design: ReflectionDesign): ScreenBlock[] {
  return [
    ...design.screens.flatMap((s) => s.blocks),
    ...(design.quick?.blocks ?? []),
    ...(design.followUp?.blocks ?? []),
  ];
}

type WordForm = 'short' | 'label' | 'card';

/** An answer as separate words: a text answer as typed, a choice as its short words (or labels). */
function answerList(
  design: ReflectionDesign,
  answerId: string,
  answers: ExerciseAnswers,
  form: WordForm,
): string[] {
  const grouped = itemsInGroup(design, answerId, answers);
  if (grouped.length > 0) return grouped;
  const a = answers[answerId];
  if (!a) return [];
  if (a.kind === 'text') {
    const t = a.text.trim();
    // An item picked from a group and since moved out of it no longer counts. (The "Last time" screen
    // has only the picked words, without the sort, and uses them as saved.)
    const pick = allBlocks(design).find((b) => b.type === 'pick' && b.id === answerId);
    if (pick?.type === 'pick' && t !== pick.none) {
      const sorted = allBlocks(design).find(
        (b): b is SortBlock => b.type === 'sort' && b.groups.some((g) => g.id === pick.from),
      );
      if (sorted && answers[sorted.id] && !itemsInGroup(design, pick.from, answers).includes(t))
        return [];
    }
    return t.length > 0 ? [t] : [];
  }
  if (a.kind !== 'choice') return [];
  const block = allBlocks(design).find(
    (b): b is Extract<ScreenBlock, { type: 'choice' }> => b.type === 'choice' && b.id === answerId,
  );
  if (!block) return [];
  // In a block written for sentences (some options have a short word), an option without one, such
  // as "Something else", has no word to put in the sentence, so the sentence's fallback is used.
  const forSentences = block.options.some((o) => o.short);
  const forCard = block.options.some((o) => o.card);
  return a.optionIds
    .map((oid) => block.options.find((o) => o.id === oid))
    .filter((o): o is ScreenOption => !!o)
    .map((o) => {
      if (o.own) return answerList(design, o.own, answers, form)[0] ?? null;
      if (form === 'card') return forCard ? o.card : o.label;
      return form === 'label' ? o.label : forSentences ? o.short : o.label;
    })
    .filter((w): w is string => !!w);
}

/** "rest", "rest and joy", "rest, joy and play": several answers inside a sentence. */
const inSentence = (words: string[]) =>
  words.length < 2 ? (words[0] ?? '') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;

/** "for a", "for a, and for b", "for a, for b, and for c". */
const chained = (words: string[], lead: string) =>
  words.map((w, i) => (i > 0 && i === words.length - 1 ? `and ${lead}${w}` : lead + w)).join(', ');

/** An answer in words. Labels are listed as on the cards, "Rest · Joy"; short words read as a sentence. */
export function answerWords(
  design: ReflectionDesign,
  answerId: string,
  answers: ExerciseAnswers,
  form: WordForm = 'short',
): string | null {
  const words = answerList(design, answerId, answers, form);
  if (words.length === 0) return null;
  const block = allBlocks(design).find((b) => b.type === 'choice' && b.id === answerId);
  const forSentences = block?.type === 'choice' && block.options.some((o) => o.short);
  const listed =
    form !== 'short' || !forSentences || itemsInGroup(design, answerId, answers).length > 0;
  return listed ? words.join(' · ') : inSentence(words);
}

/** "I" keeps its capital: "Your signal said: I need care." */
const lowerFirst = (s: string) =>
  /^I(?![a-z])/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1);
const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The member's words said back to them mid-sentence: "My sister's divorce" as "your sister's divorce". */
const saidBack = (s: string) =>
  s
    .replace(/^(?:my|our|the|an?|his|her|their|this|that)\b/i, (w) => w.toLowerCase())
    .replace(/\bmy\b/gi, 'your');

/**
 * Fills `{answerId}` tokens with the member's answers. A token may end in `|label` (the full option
 * label), `|lower`, `|lowerfirst`, `|upperfirst` or `|your` (see `saidBack`), and for wording the
 * mock-ups need: `|name` ("The Planner" spoken to: "Thank you, Planner"), `|for` ("for being ready, and
 * for getting me through school"), `|andit` ("gave me approval, and it kept me safe"), `|first`, `|card` (the option's card words), `|list` ("Tuesday · Saturday"), `|lines` (whole sentences, one after another) and `|does`
 * ("do your shoulders", "does your jaw"). Returns `null` when any token is unanswered, so a sentence is
 * never shown with a hole in it.
 */
export function fillTemplate(
  design: ReflectionDesign,
  template: string,
  answers: ExerciseAnswers,
): string | null {
  let missing = false;
  const out = template.replace(
    /\{([A-Za-z0-9_-]+)((?:\|[a-z]+)*)\}/g,
    (token: string, key: string, mods: string, at: number) => {
      const flags = mods.split('|').filter(Boolean);
      const form = flags.includes('label') ? 'label' : flags.includes('card') ? 'card' : 'short';
      let words = answerWords(design, key, answers, form);
      if (!words) {
        missing = true;
        return '';
      }
      const list = answerList(design, key, answers, form);
      if (flags.includes('list')) words = list.join(' · ');
      if (flags.includes('lines')) words = list.join(' ');
      if (flags.includes('first')) words = list[0]!;
      if (flags.includes('for')) words = chained(list, 'for ');
      if (flags.includes('andit')) words = chained(list, 'it ').replace(/^it /, '');
      if (flags.includes('name')) words = words.replace(/^the\s+/i, '');
      if (flags.includes('does')) words = `${/s$/i.test(words) ? 'do' : 'does'} your ${words}`;
      // The sentence goes on, or has its own full stop: never "breathe out.." or "a walk. again".
      if (/[ .,:]/.test(template[at + token.length] ?? '')) words = words.replace(/\.$/, '');
      if (flags.includes('lower')) words = words.toLowerCase();
      if (flags.includes('lowerfirst')) words = lowerFirst(words);
      if (flags.includes('upperfirst')) words = upperFirst(words);
      if (flags.includes('your')) words = saidBack(words);
      return words;
    },
  );
  return missing ? null : out;
}

/**
 * Text in a design that the parser left out, usually because it is over a length limit. The app would
 * simply not show it, so the publish and check scripts treat any as an error.
 */
export function droppedText(raw: unknown, design: ReflectionDesign): string[] {
  const strings = (v: unknown): string[] =>
    typeof v === 'string'
      ? [v.trim()]
      : Array.isArray(v)
        ? v.flatMap(strings)
        : v && typeof v === 'object'
          ? Object.entries(v).flatMap(([k, x]) => (k.startsWith('_') ? [] : strings(x)))
          : [];
  const kept = new Set(strings(design));
  return strings(raw).filter((s) => s && !kept.has(s));
}

/** The answer ids a string uses. */
export const tokenIds = (s: string): string[] =>
  [...s.matchAll(/\{([A-Za-z0-9_-]+)(?:\|[a-z]+)*\}/g)].map((m) => m[1]!);

/** Whether a string has `{answer}` tokens at all. */
export const hasTokens = (s: string) => /\{[A-Za-z0-9_-]+(?:\|[a-z]+)*\}/.test(s);

/** A line with {answer} tokens, or its plain wording until they are given. */
export function fillOr(
  design: ReflectionDesign,
  text: string,
  fallback: string | null,
  answers: ExerciseAnswers,
): string | null {
  return hasTokens(text) ? (fillTemplate(design, text, answers) ?? fallback) : text;
}

export type BuiltCard = {
  eyebrow: string;
  quote: string | null;
  rows: { label: string; value: string; width?: 'half' | 'third' }[];
  closingLine: string | null;
};

/** The summary card as shown: the quote and only the rows the member answered. */
export function buildCard(design: ReflectionDesign, answers: ExerciseAnswers): BuiltCard {
  const c = design.card;
  const rows = c.rows.flatMap((r) => {
    const label = fillOr(design, r.label, r.labelFallback, answers);
    const value = [r.value, ...r.fallbacks]
      .map((template) => fillTemplate(design, template, answers))
      .find((filled) => !!filled);
    return label && value ? [{ label, value, ...(r.width ? { width: r.width } : {}) }] : [];
  });
  return {
    eyebrow: fillOr(design, c.eyebrow, c.eyebrowFallback, answers) ?? c.eyebrow,
    quote: c.quote ? (fillTemplate(design, c.quote, answers) ?? c.quoteFallback) : null,
    rows,
    closingLine: c.closingLine
      ? fillOr(design, c.closingLine, c.closingLineFallback, answers)
      : null,
  };
}

/** The card as plain text, for "Save to My patterns" (the journal) and "Share it". */
export function cardText(
  design: ReflectionDesign,
  title: string,
  answers: ExerciseAnswers,
): string {
  const { quote, rows } = buildCard(design, answers);
  return [title, ...(quote ? [quote] : []), ...rows.map((r) => `${r.label}\n${r.value}`)].join(
    '\n\n',
  );
}

/** Whether a card block that compares two ratings should show: only when the first is the lower. */
export function isLower(
  design: ReflectionDesign,
  [now, before]: [string, string],
  answers: ExerciseAnswers,
): boolean {
  const a = Number(answerWords(design, now, answers) ?? NaN);
  const b = Number(answerWords(design, before, answers) ?? NaN);
  return a < b;
}

/** Everything chosen in the given answers, for "You noticed 6 signals". */
export function recapItems(
  design: ReflectionDesign,
  from: string[],
  answers: ExerciseAnswers,
): string[] {
  return from.flatMap((key) => {
    const a = answers[key];
    const block = allBlocks(design).find((b) => b.type === 'choice' && b.id === key);
    if (a?.kind !== 'choice' || block?.type !== 'choice') return [];
    return block.options.filter((o) => a.optionIds.includes(o.id) && !o.filler).map((o) => o.label);
  });
}

/* --------------------------------------------------------- kept on the device */

/**
 * One answer as it is kept. Names chosen from a map and "Write my own" are kept as words, because the
 * list they were chosen from can change before the next visit.
 */
function toKeep(
  design: ReflectionDesign,
  key: string,
  answers: ExerciseAnswers,
): ExerciseAnswer | null {
  const words = answerWords(design, key, answers);
  const a = answers[key];
  if (!words || !a) return null;
  if (a.kind !== 'choice') return a;
  const block = allBlocks(design).find((b) => b.type === 'choice' && b.id === key);
  const byWords =
    block?.type === 'choice' &&
    (block.fromMap || block.options.some((o) => o.own && a.optionIds.includes(o.id)));
  return byWords ? { kind: 'text', text: words } : a;
}

/**
 * The answers to keep on the device for the follow-up: only the ones it needs, and only text and
 * choices. `null` when any of them is unanswered, so no follow-up is promised that cannot be shown.
 */
export function followUpMemory(
  design: ReflectionDesign,
  answers: ExerciseAnswers,
): ExerciseAnswers | null {
  if (!design.followUp) return null;
  const kept: ExerciseAnswers = {};
  for (const key of design.followUp.requires) {
    const keep = toKeep(design, key, answers);
    if (!keep) return null;
    kept[key] = keep;
  }
  return kept;
}

/** The saved answers the quick version uses (the gesture, a name, their calm cues), where given. */
export function quickMemory(design: ReflectionDesign, answers: ExerciseAnswers): ExerciseAnswers {
  const kept: ExerciseAnswers = {};
  if (!design.quick) return kept;
  const used = [
    ...design.quick.items.flatMap(tokenIds),
    ...design.quick.blocks.flatMap((b) => (b.type === 'answers' ? b.from : [])),
  ];
  for (const key of used) {
    const keep = toKeep(design, key, answers);
    if (keep) kept[key] = keep;
  }
  return kept;
}

/** The quick version's lines, in their own words where they saved some. */
export function quickItems(design: ReflectionDesign, saved: ExerciseAnswers): string[] {
  const q = design.quick;
  if (!q) return [];
  return q.items.map((x, i) => fillOr(design, x, q.fallbackItems[i] ?? null, saved) ?? x);
}

/* ------------------------------------------------ maps (Protective Pattern Mapping) */

/** A pattern the member mapped and saved: what they called it, what they needed, what it costs. */
export type ProtectionMap = { name: string; needed: string | null; costs: string[] };

const MAX_MAPS = 5;
const mapOptionId = (i: number) => `map-${i}`;

/** The map a finished tool makes, or `null` when it makes none or the pattern was not named. */
export function mapFrom(design: ReflectionDesign, answers: ExerciseAnswers): ProtectionMap | null {
  if (!design.map) return null;
  const { name, needed, costs } = design.map;
  const called = answerWords(design, name, answers);
  if (!called) return null;
  return {
    name: called.replace(/\.$/, '').slice(0, 60),
    needed: needed ? (answerWords(design, needed, answers)?.slice(0, 280) ?? null) : null,
    costs: costs ? recapItems(design, [costs], answers) : [],
  };
}

/** Adds a map, newest first. Mapping the same name again replaces it. */
export function addMap(maps: ProtectionMap[], map: ProtectionMap): ProtectionMap[] {
  const others = maps.filter((m) => m.name.toLowerCase() !== map.name.toLowerCase());
  return [map, ...others].slice(0, MAX_MAPS);
}

/** Reads back what was stored; anything unexpected is dropped rather than shown. */
export function parseMaps(raw: unknown): ProtectionMap[] {
  return (Array.isArray(raw) ? raw : []).slice(0, MAX_MAPS).flatMap((x) => {
    const m = rec(x);
    const name = m ? str(m.name, 60) : null;
    if (!m || !name) return [];
    const costs = (Array.isArray(m.costs) ? m.costs : [])
      .map((c) => str(c, 80))
      .filter((c): c is string => !!c);
    return [{ name, needed: str(m.needed, 300), costs }];
  });
}

/** The design with the member's saved names at the top of its "from your map" lists. */
export function withMaps(design: ReflectionDesign, maps: ProtectionMap[]): ReflectionDesign {
  if (maps.length === 0) return design;
  const saved = maps.map((m, i): ScreenOption => ({
    id: mapOptionId(i),
    label: `${m.name} · from your map`,
    short: m.name,
    hint: null,
    goto: null,
    own: null,
    filler: false,
    card: null,
  }));
  return {
    ...design,
    screens: design.screens.map((s) => ({
      ...s,
      blocks: s.blocks.map((b) =>
        b.type === 'choice' && b.fromMap ? { ...b, options: [...saved, ...b.options] } : b,
      ),
    })),
  };
}

/** With no maps yet, a list whose only choice is "One I haven't mapped yet" starts on that choice. */
export function startingAnswers(design: ReflectionDesign): ExerciseAnswers {
  const answers: ExerciseAnswers = {};
  for (const b of design.screens.flatMap((s) => s.blocks)) {
    if (b.type === 'choice' && b.fromMap && b.options.length === 1)
      answers[b.id] = { kind: 'choice', optionIds: [b.options[0]!.id] };
  }
  return answers;
}

function chosenMap(
  design: ReflectionDesign,
  answers: ExerciseAnswers,
  maps: ProtectionMap[],
): ProtectionMap | null {
  for (const b of design.screens.flatMap((s) => s.blocks)) {
    const a = b.type === 'choice' && b.fromMap ? answers[b.id] : undefined;
    if (a?.kind !== 'choice') continue;
    const i = maps.findIndex((_, n) => a.optionIds.includes(mapOptionId(n)));
    if (i >= 0) return maps[i]!;
  }
  return null;
}

/** The answers plus what the chosen map says, as `{map-needed}` and `{map-costs}`. */
export function withMapAnswers(
  design: ReflectionDesign,
  answers: ExerciseAnswers,
  maps: ProtectionMap[],
): ExerciseAnswers {
  const map = chosenMap(design, answers, maps);
  if (!map) return answers;
  return {
    ...answers,
    ...(map.needed ? { 'map-needed': { kind: 'text' as const, text: map.needed } } : {}),
    ...(map.costs.length > 0
      ? { 'map-costs': { kind: 'text' as const, text: map.costs.join(' · ') } }
      : {}),
  };
}

/** On reaching a screen: ticks the costs saved on the chosen map, unless they already answered. */
export function prefillFromMap(
  design: ReflectionDesign,
  screenId: string,
  answers: ExerciseAnswers,
  maps: ProtectionMap[],
): ExerciseAnswers {
  const map = chosenMap(design, answers, maps);
  const screen = design.screens.find((s) => s.id === screenId);
  if (!map || !screen) return answers;
  const filled = { ...answers };
  for (const b of screen.blocks) {
    if (b.type !== 'choice' || !b.costsFromMap || answers[b.id]) continue;
    const optionIds = b.options.filter((o) => map.costs.includes(o.label)).map((o) => o.id);
    if (optionIds.length > 0) filled[b.id] = { kind: 'choice', optionIds };
  }
  return filled;
}

/** Records an answer. Choosing another name clears the costs ticked from the previous map. */
export function giveAnswer(
  design: ReflectionDesign,
  answers: ExerciseAnswers,
  key: string,
  answer: ExerciseAnswer,
): ExerciseAnswers {
  const next = { ...answers, [key]: answer };
  const blocks = design.screens.flatMap((s) => s.blocks);
  if (blocks.some((b) => b.type === 'choice' && b.fromMap && b.id === key)) {
    for (const b of blocks) if (b.type === 'choice' && b.costsFromMap) delete next[b.id];
  }
  return next;
}
