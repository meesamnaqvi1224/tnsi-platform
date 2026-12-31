/**
 * Guided exercises: short, interactive practices made of typed steps (a prompt, a choice, a scale,
 * a written answer, a pause) that end in a summary and a closing. One renderer per platform (the
 * website and the app) draws any exercise from this shape, so a new exercise is CMS content, not
 * code. The content lives in Sanity (`guidedExercise`); everything here is pure and shared by both
 * apps: what a valid exercise looks like, when a step may be continued, and how the answers are
 * summarised.
 *
 * Privacy: a member's answers are held in memory for the length of the session and shown back in the
 * summary. They are never sent anywhere or stored; only the completion of the practice is recorded.
 */

/** The `practices.interactive_key` prefix of an exercise, e.g. `exercise:early-warning-signs`. */
export const EXERCISE_KEY_PREFIX = 'exercise:';

/**
 * The reusable safety wording for reflection tools, exactly as Caroline approved it on 2 Dec 2026. One
 * place, so a wording change is one edit and both apps show the same words.
 */
export const REFLECTION_TEXT = {
  /** Shown on the last screen of every reflection tool. */
  footer:
    'You can skip any step or stop at any time. If this brings up a lot, pause. Look around the room, feel your feet on the floor and take a comfortable breath. If it stays with you, talk to someone you trust or a professional. This is a reflection tool. It is not therapy or medical advice. If you are in immediate danger, contact your local emergency services.',
  /** Shown before Begin on the heavier tools. */
  contentNote:
    'This tool asks you to think about something difficult. Choose something that feels manageable today, not the hardest thing. You decide how much to write, and you can leave any answer blank.',
  /** Shown on tools that ask someone to speak up, reach out, be more visible or say no. */
  safePlace:
    'Choose a place that feels safe. If speaking up, reaching out or being more visible could put you at risk, you can leave this one for now. That is a valid choice.',
  skip: 'Skip this step',
  whyThisWorks: 'Why this works',
} as const;

/**
 * "Save to my journal" for a finished reflection tool. The member chooses; nothing is saved otherwise.
 * Working wording, pending Caroline's read. Shared so the website and the app say the same thing.
 */
export const REFLECTION_JOURNAL_TEXT = {
  save: 'Save to my journal',
  saving: 'Saving…',
  saved: 'Saved to your journal.',
  open: 'Open My Reflections',
  note: 'Your answers are only kept if you choose to save them to your journal. Otherwise they are gone when you leave.',
  failed: 'We could not save this just now. Your answers are still here, so you can try again.',
  notNow: 'Not now',
  /** Replaces the "not saved" line while the journal is on, so it stays true next to the save button. */
  onlyHere:
    'Your answers stay on this device. They are only kept if you choose to save them to your journal at the end. Otherwise only the fact that you finished is recorded.',
} as const;

import { parseReflectionDesign, type ReflectionDesign } from './screens';
import { parseRitual, ritualScreen, ritualSteps, type Ritual } from './ritual';
import { parseSelfTalkScript, SELF_TALK_TEXT, type SelfTalkScript } from './self-talk';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isExerciseSlug(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 64 && SLUG.test(value);
}

export function exerciseInteractiveKey(slug: string): string {
  return `${EXERCISE_KEY_PREFIX}${slug}`;
}

/** The exercise a practice opens, or `null` for any other practice. */
export function guidedExerciseSlug(practice: {
  contentType: string;
  interactiveKey?: string | null;
}): string | null {
  if (practice.contentType !== 'interactive') return null;
  const key = practice.interactiveKey;
  if (typeof key !== 'string' || !key.startsWith(EXERCISE_KEY_PREFIX)) return null;
  const slug = key.slice(EXERCISE_KEY_PREFIX.length);
  return isExerciseSlug(slug) ? slug : null;
}

export type ExerciseOption = { id: string; label: string };

export type ExerciseStep =
  | { id: string; type: 'prompt'; title: string | null; body: string }
  | {
      id: string;
      type: 'choice';
      question: string;
      help: string | null;
      options: ExerciseOption[];
      /** More than one option may be chosen. */
      multiple: boolean;
      /** The member may move on without choosing ("Skip this step"). */
      skippable: boolean;
    }
  | {
      id: string;
      type: 'scale';
      question: string;
      help: string | null;
      /** The scale runs 1..max. */
      max: number;
      lowLabel: string;
      highLabel: string;
      /** The member may move on without choosing ("Skip this step"). */
      skippable: boolean;
    }
  | {
      id: string;
      type: 'text';
      question: string;
      help: string | null;
      placeholder: string | null;
    }
  | { id: string; type: 'pause'; title: string | null; body: string; actionLabel: string };

export type ExerciseSummaryConfig = {
  heading: string;
  intro: string | null;
  /** Show the member's own answers back to them. */
  showAnswers: boolean;
  /** Pairs of scale steps (for example before and after a practice) shown side by side. */
  compare: { label: string; beforeStepId: string; afterStepId: string }[];
};

/**
 * A "reflection tool" is a guided exercise that is shown with the approved safety wording (below), an
 * optional content note before the member begins, an optional "choose a place that feels safe" line, and
 * a modest "Why this works" panel. Approved by Caroline on 2 Dec 2026.
 */
export type ExerciseKind = 'exercise' | 'reflection' | 'self-talk' | 'ritual';

export type GuidedExercise = {
  slug: string;
  title: string;
  subtitle: string | null;
  intro: string;
  durationLabel: string | null;
  kind: ExerciseKind;
  /** Show the content note before the heavier tools (see `REFLECTION_TEXT.contentNote`). */
  contentNote: boolean;
  /** Show the safe-place line on tools that ask someone to speak up, reach out or be more visible. */
  safePlace: boolean;
  /** A short, modest explanation shown at the end. No claim about what the tool does to the nervous system or brain. */
  whyThisWorks: string | null;
  steps: ExerciseStep[];
  summary: ExerciseSummaryConfig | null;
  closing: { heading: string; message: string };
  /** Caroline's screen-by-screen design (see ./screens). `null`: the simple step-by-step screen. */
  design: ReflectionDesign | null;
  /** A Self-Talk Script (see ./self-talk), on `kind: 'self-talk'` only. */
  selfTalk: SelfTalkScript | null;
  /** A ritual (see ./ritual), on `kind: 'ritual'` only. */
  ritual: Ritual | null;
};

/* ------------------------------------------------------------------ parsing */

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

function text(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= max ? trimmed : null;
}

const optionalText = (value: unknown, max: number): string | null => text(value, max);

const ID = /^[A-Za-z0-9_-]{1,64}$/;

function parseStep(raw: unknown): ExerciseStep | null {
  const s = asRecord(raw);
  if (!s) return null;
  const id = typeof s.id === 'string' && ID.test(s.id) ? s.id : null;
  if (!id) return null;

  switch (s.type) {
    case 'prompt': {
      const body = text(s.body, 1200);
      return body ? { id, type: 'prompt', title: optionalText(s.title, 120), body } : null;
    }
    case 'pause': {
      const body = text(s.body, 1200);
      if (!body) return null;
      return {
        id,
        type: 'pause',
        title: optionalText(s.title, 120),
        body,
        actionLabel: optionalText(s.actionLabel, 40) ?? 'Continue',
      };
    }
    case 'choice': {
      const question = text(s.question, 300);
      if (!question || !Array.isArray(s.options)) return null;
      const options: ExerciseOption[] = [];
      for (const rawOption of s.options) {
        const o = asRecord(rawOption);
        const optionId = o && typeof o.id === 'string' && ID.test(o.id) ? o.id : null;
        const label = o ? text(o.label, 160) : null;
        if (!optionId || !label || options.some((x) => x.id === optionId)) return null;
        options.push({ id: optionId, label });
      }
      if (options.length < 2 || options.length > 12) return null;
      return {
        id,
        type: 'choice',
        question,
        help: optionalText(s.help, 400),
        options,
        multiple: s.multiple === true,
        skippable: s.skippable === true,
      };
    }
    case 'scale': {
      const question = text(s.question, 300);
      const lowLabel = text(s.lowLabel, 60);
      const highLabel = text(s.highLabel, 60);
      const max = typeof s.max === 'number' && Number.isInteger(s.max) ? s.max : 5;
      if (!question || !lowLabel || !highLabel || max < 3 || max > 10) return null;
      return {
        id,
        type: 'scale',
        question,
        help: optionalText(s.help, 400),
        max,
        lowLabel,
        highLabel,
        skippable: s.skippable === true,
      };
    }
    case 'text': {
      const question = text(s.question, 300);
      return question
        ? {
            id,
            type: 'text',
            question,
            help: optionalText(s.help, 400),
            placeholder: optionalText(s.placeholder, 120),
          }
        : null;
    }
    default:
      return null;
  }
}

/**
 * Turns whatever the CMS returned into a valid exercise, or `null` when anything essential is
 * missing or malformed. Content is never trusted: a half-edited document must not crash a screen,
 * so the apps show "not available" instead of a broken exercise.
 */
export function parseGuidedExercise(raw: unknown): GuidedExercise | null {
  const e = asRecord(raw);
  if (!e) return null;
  if (e.kind === 'self-talk') return parseSelfTalkExercise(e);
  if (e.kind === 'ritual') return parseRitualExercise(e);

  const slug = isExerciseSlug(e.slug) ? e.slug : null;
  const title = text(e.title, 120);
  const intro = text(e.intro, 1200);
  const closing = asRecord(e.closing);
  const closingHeading = closing ? text(closing.heading, 160) : null;
  const closingMessage = closing ? text(closing.message, 1200) : null;
  if (!slug || !title || !intro || !closingHeading || !closingMessage) return null;
  if (!Array.isArray(e.steps) || e.steps.length === 0 || e.steps.length > 40) return null;

  const steps: ExerciseStep[] = [];
  for (const rawStep of e.steps) {
    const step = parseStep(rawStep);
    if (!step || steps.some((x) => x.id === step.id)) return null;
    steps.push(step);
  }

  let summary: ExerciseSummaryConfig | null = null;
  const rawSummary = asRecord(e.summary);
  if (rawSummary) {
    const heading = text(rawSummary.heading, 160);
    if (!heading) return null;
    const compare: ExerciseSummaryConfig['compare'] = [];
    for (const rawPair of Array.isArray(rawSummary.compare) ? rawSummary.compare : []) {
      const pair = asRecord(rawPair);
      const label = pair ? text(pair.label, 120) : null;
      const before = steps.find((x) => x.id === pair?.beforeStepId);
      const after = steps.find((x) => x.id === pair?.afterStepId);
      // A comparison only makes sense between two scales of the same length.
      if (
        !pair ||
        !label ||
        before?.type !== 'scale' ||
        after?.type !== 'scale' ||
        before.max !== after.max
      ) {
        return null;
      }
      compare.push({ label, beforeStepId: before.id, afterStepId: after.id });
    }
    summary = {
      heading,
      intro: optionalText(rawSummary.intro, 600),
      showAnswers: rawSummary.showAnswers !== false,
      compare,
    };
  }

  return {
    slug,
    title,
    subtitle: optionalText(e.subtitle, 160),
    intro,
    durationLabel: optionalText(e.durationLabel, 40),
    kind: e.kind === 'reflection' ? 'reflection' : 'exercise',
    contentNote: e.contentNote === true,
    safePlace: e.safePlace === true,
    whyThisWorks: optionalText(e.whyThisWorks, 1200),
    steps,
    summary,
    closing: { heading: closingHeading, message: closingMessage },
    design: e.kind === 'reflection' ? parseReflectionDesign(e.design) : null,
    selfTalk: null,
    ritual: null,
  };
}

/**
 * A Self-Talk Script is its own content (`selfTalk`), with no steps to write. An app installed before
 * these existed draws `steps`, so it is given the words and the questions as simple ones.
 */
function parseSelfTalkExercise(e: Record<string, unknown>): GuidedExercise | null {
  const slug = isExerciseSlug(e.slug) ? e.slug : null;
  const title = text(e.title, 120);
  const script = parseSelfTalkScript(e.selfTalk);
  if (!slug || !title || !script) return null;
  const T = SELF_TALK_TEXT;
  return {
    slug,
    title,
    subtitle: null,
    intro: script.whenToUse,
    durationLabel: script.meta.split(' · ')[0] ?? null,
    kind: 'self-talk',
    contentNote: false,
    safePlace: false,
    whyThisWorks: null,
    steps: [
      { id: 'settle', type: 'prompt', title: T.settle.heading, body: T.settle.cue },
      {
        id: 'words',
        type: 'prompt',
        title: T.words.title,
        body: [...script.phrases.map((p) => `“${p.text}”`), script.wordsNote].join('\n\n'),
      },
      ...script.questions.map((question, i): ExerciseStep => ({
        id: `reflect-${i + 1}`,
        type: 'text',
        question,
        help: null,
        placeholder: T.reflect.placeholder,
      })),
    ],
    summary: null,
    closing: { heading: T.finish.heading, message: `${T.finish.note} ${T.finish.support}` },
    design: null,
    selfTalk: script,
    ritual: null,
  };
}

/** The same for a ritual: an older app shows each step's own words as a simple prompt. */
function parseRitualExercise(e: Record<string, unknown>): GuidedExercise | null {
  const slug = isExerciseSlug(e.slug) ? e.slug : null;
  const title = text(e.title, 120);
  const ritual = parseRitual(e.ritual);
  if (!slug || !title || !ritual) return null;
  const words = (screen: Ritual['screens'][number]) =>
    screen.blocks
      .flatMap((b) => {
        // Only what shows before anything is chosen.
        if (b.when && !/=$/.test(b.when)) return [];
        if (b.type === 'quote')
          return b.lines.some((l) => l.includes('{')) ? [] : [b.lines.join('\n')];
        if (b.type === 'picture') return b.states[0]!.text ?? [];
        return b.type === 'text' || b.type === 'label' || b.type === 'line' ? [b.text] : [];
      })
      .concat(screen.note ?? [])
      .join('\n\n');
  const finish = ritualScreen(ritual, 'finish');
  return {
    slug,
    title,
    subtitle: ritual.tagline,
    intro: (ritual.intro ?? ritual.useWhen).replaceAll('**', ''),
    durationLabel: optionalText(e.durationLabel, 40),
    kind: 'ritual',
    contentNote: false,
    safePlace: false,
    whyThisWorks: null,
    steps: ritualSteps(ritual).map((s) => ({
      id: s.id,
      type: 'prompt',
      title: s.heading,
      body: words(s) || s.eyebrow,
    })),
    summary: null,
    closing: { heading: finish.eyebrow, message: words(finish) || finish.heading },
    design: null,
    selfTalk: null,
    ritual,
  };
}

/* ------------------------------------------------------------------- answers */

export type ExerciseAnswer =
  | { kind: 'choice'; optionIds: string[] }
  | { kind: 'scale'; value: number }
  | { kind: 'text'; text: string }
  /** The member's own list, each item put under one heading (reflection tools' sort steps). */
  | { kind: 'sort'; placed: { item: string; group: string }[] };

export type ExerciseAnswers = Record<string, ExerciseAnswer>;

/**
 * Whether the member may move on from a step. A choice needs at least one option and a scale needs a
 * value, so a summary is never built from blanks. A written answer is always optional: nobody is
 * required to put something sensitive into words to finish.
 */
export function canContinue(step: ExerciseStep, answer: ExerciseAnswer | undefined): boolean {
  // "Skip this step": a skippable step never blocks, answered or not. An answer that is given must still be valid.
  if ((step.type === 'choice' || step.type === 'scale') && step.skippable && !answer) return true;
  switch (step.type) {
    case 'choice':
      return (
        answer?.kind === 'choice' &&
        answer.optionIds.length > 0 &&
        answer.optionIds.every((id) => step.options.some((o) => o.id === id))
      );
    case 'scale':
      return (
        answer?.kind === 'scale' &&
        Number.isInteger(answer.value) &&
        answer.value >= 1 &&
        answer.value <= step.max
      );
    default:
      return true;
  }
}

/** Whether to offer "Skip this step" now: the step allows it and nothing has been chosen yet. */
export function offersSkip(step: ExerciseStep, answer: ExerciseAnswer | undefined): boolean {
  if (step.type !== 'choice' && step.type !== 'scale') return false;
  if (!step.skippable) return false;
  if (!answer) return true;
  return answer.kind === 'choice' ? answer.optionIds.length === 0 : false;
}

/** Chooses an option, replacing the previous choice unless the step allows several. */
export function toggleChoice(
  step: Extract<ExerciseStep, { type: 'choice' }>,
  current: ExerciseAnswer | undefined,
  optionId: string,
): ExerciseAnswer {
  const chosen = current?.kind === 'choice' ? current.optionIds : [];
  if (!step.multiple) return { kind: 'choice', optionIds: [optionId] };
  return {
    kind: 'choice',
    optionIds: chosen.includes(optionId)
      ? chosen.filter((id) => id !== optionId)
      : [...chosen, optionId],
  };
}

/** The answer in words, or `null` when there is nothing to show (an unanswered or empty step). */
export function answerLabel(step: ExerciseStep, answer: ExerciseAnswer | undefined): string | null {
  if (!answer) return null;
  if (step.type === 'choice' && answer.kind === 'choice') {
    const labels = answer.optionIds
      .map((id) => step.options.find((o) => o.id === id)?.label)
      .filter((label): label is string => !!label);
    return labels.length > 0 ? labels.join(', ') : null;
  }
  if (step.type === 'scale' && answer.kind === 'scale') {
    return `${answer.value} of ${step.max}`;
  }
  if (step.type === 'text' && answer.kind === 'text') {
    const value = answer.text.trim();
    return value.length > 0 ? value : null;
  }
  return null;
}

export type SummaryRow = { stepId: string; question: string; value: string };
export type SummaryComparison = {
  label: string;
  before: number;
  after: number;
  max: number;
  /** Neutral wording: a change in either direction, or none, is simply information. */
  change: 'higher' | 'lower' | 'the same';
};

/** What the summary screen shows: the member's own answers and any before/after comparisons. */
export function buildSummary(
  exercise: GuidedExercise,
  answers: ExerciseAnswers,
): { rows: SummaryRow[]; comparisons: SummaryComparison[] } {
  const rows: SummaryRow[] = [];
  for (const step of exercise.steps) {
    if (step.type === 'prompt' || step.type === 'pause') continue;
    const value = answerLabel(step, answers[step.id]);
    if (value) rows.push({ stepId: step.id, question: step.question, value });
  }

  const comparisons: SummaryComparison[] = [];
  for (const pair of exercise.summary?.compare ?? []) {
    const before = answers[pair.beforeStepId];
    const after = answers[pair.afterStepId];
    const step = exercise.steps.find((s) => s.id === pair.beforeStepId);
    if (before?.kind !== 'scale' || after?.kind !== 'scale' || step?.type !== 'scale') continue;
    comparisons.push({
      label: pair.label,
      before: before.value,
      after: after.value,
      max: step.max,
      change:
        after.value > before.value ? 'higher' : after.value < before.value ? 'lower' : 'the same',
    });
  }
  return { rows, comparisons };
}

/** The change between two scale answers as a plain sentence, with no judgement either way. */
export function changeSentence(change: SummaryComparison['change']): string {
  return change === 'the same'
    ? 'Your number is the same as before.'
    : `Your number is ${change} than before.`;
}

/** How far through the exercise the member is, 0..1, for a quiet progress indicator. */
export function exerciseProgress(index: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(1, Math.max(0, index / total));
}

/** Journal limits (mirrors packages/db journal-entries.ts; kept here so core stays free of the database package). */
const JOURNAL_ENTRY_LIMITS = { title: 200, content: 20_000, promptText: 2_000 } as const;

export type ExerciseJournalEntry = {
  title: string;
  content: string;
  promptId: string;
  promptText: string;
};

/**
 * What "Save to my journal" would write for a finished reflection tool: the member's own answers, each
 * under the question it answered, plus any before/after numbers in neutral wording. Only things the
 * member actually answered are included. Returns null when there is nothing to save (every step
 * skipped), so the button is not offered for an empty entry. Nothing is saved unless the member chooses.
 */
export function buildJournalEntry(
  exercise: GuidedExercise,
  answers: ExerciseAnswers,
): ExerciseJournalEntry | null {
  const { rows, comparisons } = buildSummary(exercise, answers);
  if (rows.length === 0) return null;
  const blocks = rows.map((row) => `${row.question}\n${row.value}`);
  for (const c of comparisons) {
    blocks.push(`${c.label}\nBefore: ${c.before} of ${c.max}. After: ${c.after} of ${c.max}.`);
  }
  const content = blocks.join('\n\n').slice(0, JOURNAL_ENTRY_LIMITS.content);
  return {
    title: exercise.title.slice(0, JOURNAL_ENTRY_LIMITS.title),
    content,
    promptId: exercise.slug,
    promptText: exercise.title.slice(0, JOURNAL_ENTRY_LIMITS.promptText),
  };
}
