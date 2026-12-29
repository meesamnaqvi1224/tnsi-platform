'use client';

import * as React from 'react';
import NextLink from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, ChevronLeft, Pause } from 'lucide-react';
import { buttonVariants, cn, Heading } from '@tnsi/ui';
import {
  afterStep,
  canLeaveStep,
  chosenWords,
  emptySelfTalkAnswers,
  gentlerWords,
  howIFelt,
  JOURNAL_CONSENT_VERSION,
  offersYou,
  OWN_PHRASE,
  parsePlace,
  phraseText,
  placeToKeep,
  REFLECTION_JOURNAL_TEXT,
  SELF_TALK_SAVE_TEXT,
  SELF_TALK_STEPS,
  SELF_TALK_TEXT as T,
  selfTalkEntry,
  writtenNotes,
  type GuidedExercise,
  type SelfTalkAnswers,
  type SelfTalkScript,
  type SelfTalkStep,
} from '@tnsi/core';
import { ResetBrand, ResetShell } from '../ninety-second-reset/reset-shell';
import { ConsentNotice } from '@/components/dashboard/reflections/consent-notice';
import { reflectionsApi } from '@/lib/reflections-web-client';
import { recordExerciseCompletion } from '@/lib/record-exercise-completion';
import type { ExerciseJournalState } from '@/lib/exercise-journal';

const PRACTICES_HREF = '/dashboard/practices';

type Screen = 'start' | SelfTalkStep | 'shorter' | 'finish';

const focusRing =
  'focus-visible:ring-2 focus-visible:ring-(--rs-bronze) focus-visible:outline-none';
const primaryButton = cn(
  buttonVariants({ size: 'lg' }),
  'h-14 w-full rounded-full bg-(--rs-ink) px-10 text-base text-(--rs-ground) hover:bg-(--rs-ink)/90 disabled:opacity-40 sm:w-auto',
);
const outlineButton = cn(
  'inline-flex h-14 w-full items-center justify-center rounded-full border border-(--rs-bronze) px-10 text-base text-(--rs-ink) hover:bg-(--rs-wash) sm:w-auto',
  focusRing,
);
const linkButton = cn(
  'inline-flex min-h-11 w-fit items-center rounded-sm text-left text-sm text-(--rs-bronze-text) underline underline-offset-4',
  focusRing,
);
const eyebrow = 'text-xs font-medium tracking-[0.18em] text-(--rs-bronze-text) uppercase';
const soft = 'text-sm leading-relaxed text-(--rs-ink-soft)';
const softCard = 'rounded-2xl bg-(--rs-wash) p-4 text-base leading-relaxed text-(--rs-ink)';
const quoteText = 'font-heading text-xl leading-snug text-(--rs-ink) italic sm:text-2xl';
const field = cn(
  'mt-2 w-full rounded-2xl border border-(--rs-line) bg-(--rs-card) p-4 text-base text-(--rs-ink) placeholder:text-(--rs-ink-soft)',
  focusRing,
);

/**
 * A Self-Talk Script, screen by screen as in Caroline's design. The wording, the order of the screens
 * and what is saved come from `@tnsi/core`, shared with the app; this only draws them.
 *
 * Answers stay in memory. "Finish for now" keeps the member's place in this browser under their own id,
 * without anything they wrote; "Save to My scripts" writes to their journal only when they choose it.
 */
export function SelfTalkExperience({
  exercise,
  script,
  journal,
  memberId,
}: {
  exercise: GuidedExercise;
  script: SelfTalkScript;
  journal: ExerciseJournalState;
  memberId: string;
}) {
  const router = useRouter();
  const [screen, setScreen] = React.useState<Screen>('start');
  const [history, setHistory] = React.useState<Screen[]>([]);
  const [paused, setPaused] = React.useState(false);
  const [answers, setAnswers] = React.useState<SelfTalkAnswers>(emptySelfTalkAnswers);
  const headingRef = React.useRef<HTMLHeadingElement>(null);
  const recorded = React.useRef(false);
  const placeKey = `self-talk-place.${memberId}.${exercise.slug}`;

  // Move focus to the new screen's heading so a keyboard or screen-reader user lands on it.
  const opened = React.useRef(false);
  React.useEffect(() => {
    if (opened.current) headingRef.current?.focus();
    opened.current = true;
  }, [screen, paused]);

  const set = (change: Partial<SelfTalkAnswers>) => setAnswers((a) => ({ ...a, ...change }));
  const go = (to: Screen) => {
    setHistory((h) => [...h, screen]);
    setScreen(to);
    setPaused(false);
    if (to === 'finish') complete();
  };
  const back = () => {
    setScreen(history.at(-1) ?? 'start');
    setHistory((h) => h.slice(0, -1));
  };
  const complete = () => {
    storage((s) => s.removeItem(placeKey));
    if (recorded.current) return;
    recorded.current = true;
    recordExerciseCompletion(exercise.slug);
  };
  const begin = () => {
    const kept = storage((s) => parsePlace(JSON.parse(s.getItem(placeKey) ?? 'null'), script));
    if (kept) setAnswers(kept.answers);
    go(kept?.step ?? 'arrive');
  };

  const step = SELF_TALK_STEPS.find((s) => s === screen);
  const finishForNow = () => {
    if (step) {
      const place = JSON.stringify(placeToKeep(step, answers));
      storage((s) => s.setItem(placeKey, place));
    }
    router.push(PRACTICES_HREF);
  };

  const heading = (text: string, className?: string) => (
    <Heading
      as="h1"
      ref={headingRef}
      tabIndex={-1}
      className={cn(
        'font-heading text-3xl leading-tight font-medium text-balance text-(--rs-ink) outline-none',
        className,
      )}
    >
      {text}
    </Heading>
  );

  let body: React.ReactNode;
  if (paused) {
    body = (
      <PauseView
        heading={heading(T.pauseScreen.heading)}
        onResume={() => setPaused(false)}
        onStop={finishForNow}
        onShorter={() => go('shorter')}
      />
    );
  } else if (screen === 'start') {
    body = (
      <>
        <div>
          <p className={eyebrow}>{script.eyebrow}</p>
          {heading(exercise.title, 'mt-2 sm:text-4xl')}
          <p className={cn(soft, 'mt-2')}>{script.meta}</p>
        </div>
        <div>
          <p className={eyebrow}>{T.whenToUse}</p>
          <p className="mt-1 text-base leading-relaxed text-(--rs-ink)">{script.whenToUse}</p>
        </div>
        <ol className="flex flex-col gap-2">
          {SELF_TALK_STEPS.map((s, i) => (
            <li key={s} className="flex items-center gap-4 rounded-2xl bg-(--rs-wash) px-4 py-2.5">
              <span
                aria-hidden
                className="flex size-7 shrink-0 items-center justify-center rounded-full border border-(--rs-bronze) text-sm text-(--rs-ink)"
              >
                {i + 1}
              </span>
              <span>
                <span className="block font-medium text-(--rs-ink)">
                  {s === 'words' ? T.words.title : T.outline[s].title}
                </span>
                <span className={soft}>{outlineHint(script, s)}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className={soft}>{T.private}</p>
        <div>
          <button type="button" className={primaryButton} onClick={begin}>
            {T.begin}
          </button>
        </div>
      </>
    );
  } else if (screen === 'shorter') {
    body = (
      <>
        <div>
          <p className={eyebrow}>{T.shorter.eyebrow}</p>
          {heading(T.shorter.heading, 'mt-2')}
        </div>
        <ol className="flex flex-col gap-3">
          {T.shorter.steps.map((line, i) => (
            <li key={line} className={cn(softCard, 'flex gap-3')}>
              <span className="text-(--rs-bronze-text)">{i + 1}</span>
              {line}
            </li>
          ))}
        </ol>
        <p className={soft}>{T.shorter.lead}</p>
        <blockquote className="rounded-2xl border border-(--rs-bronze) p-5">
          <p className={quoteText}>“{chosenWords(script, answers)}”</p>
        </blockquote>
        <p className={soft}>{T.shorter.note}</p>
        <div>
          <button
            type="button"
            className={primaryButton}
            onClick={() => {
              complete();
              router.push(PRACTICES_HREF);
            }}
          >
            {T.shorter.finish}
          </button>
        </div>
      </>
    );
  } else if (screen === 'finish') {
    const felt = howIFelt(answers);
    const wrote = writtenNotes(answers);
    body = (
      <>
        <div>
          <p className={eyebrow}>{T.finish.eyebrow}</p>
          {heading(T.finish.heading, 'mt-2')}
        </div>
        <div className="flex flex-col gap-4 rounded-2xl border border-(--rs-bronze) bg-(--rs-wash) p-5">
          {script.mode === 'choose' ? <p className={eyebrow}>{T.finish.chosen}</p> : null}
          <p className={quoteText}>“{chosenWords(script, answers)}”</p>
          {felt ? <CardRow label={T.finish.felt}>{felt}</CardRow> : null}
          {wrote.length > 0 ? (
            <CardRow label={script.wroteLabel}>{wrote.join('\n')}</CardRow>
          ) : null}
        </div>
        <p className={soft}>{T.finish.note}</p>
        <p className={soft}>{T.finish.support}</p>
        <div className="flex flex-col gap-3">
          <SaveScript exercise={exercise} script={script} answers={answers} journal={journal} />
          <NextLink href={PRACTICES_HREF} className={outlineButton}>
            {T.finish.done}
          </NextLink>
        </div>
      </>
    );
  } else {
    body = (
      <>
        <StepBody
          step={screen}
          script={script}
          answers={answers}
          set={set}
          heading={heading}
          onStop={() => setPaused(true)}
        />
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className={primaryButton}
            disabled={!canLeaveStep(script, screen, answers)}
            onClick={() => go(afterStep(screen, answers))}
          >
            {T.next}
          </button>
          {screen === 'reflect' ? (
            <button
              type="button"
              className={outlineButton}
              onClick={() => {
                set({ notes: [] });
                go('finish');
              }}
            >
              {T.skip}
            </button>
          ) : null}
        </div>
      </>
    );
  }

  const n = step ? SELF_TALK_STEPS.indexOf(step) + 1 : 0;
  return (
    <ResetShell>
      <header className="flex min-h-11 items-center justify-between gap-4">
        {paused || screen === 'finish' ? (
          <ResetBrand />
        ) : screen === 'start' ? (
          <NextLink href={PRACTICES_HREF} className={backLink}>
            <ChevronLeft aria-hidden className="size-4" />
            {T.back}
          </NextLink>
        ) : (
          <button type="button" className={backLink} onClick={back}>
            <ChevronLeft aria-hidden className="size-4" />
            {T.back}
          </button>
        )}
        {step && !paused ? (
          <div className="flex items-center gap-3">
            <span className={soft}>{T.stepOf(n, SELF_TALK_STEPS.length)}</span>
            <button
              type="button"
              className={cn(
                'inline-flex min-h-11 items-center gap-2 rounded-full border border-(--rs-line) px-4 text-sm text-(--rs-ink) hover:border-(--rs-bronze)',
                focusRing,
              )}
              onClick={() => setPaused(true)}
            >
              <Pause aria-hidden className="size-3.5 text-(--rs-bronze)" />
              {T.pause}
            </button>
          </div>
        ) : null}
      </header>
      {step && !paused ? (
        <div
          role="progressbar"
          aria-label="Progress"
          aria-valuemin={0}
          aria-valuemax={SELF_TALK_STEPS.length}
          aria-valuenow={n}
          className="mt-4 flex w-full max-w-xl gap-1.5 self-center"
        >
          {SELF_TALK_STEPS.map((s, i) => (
            <span
              key={s}
              className={cn(
                'h-1 flex-1 rounded-full',
                i < n ? 'bg-(--rs-bronze)' : 'bg-(--rs-line)',
              )}
            />
          ))}
        </div>
      ) : null}
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 py-8">
        {body}
      </main>
    </ResetShell>
  );
}

const backLink = cn(
  'inline-flex min-h-11 items-center gap-1 rounded-sm text-sm text-(--rs-ink)',
  focusRing,
);

/** Browser storage can be switched off or full; the script works the same without a kept place. */
function storage<R>(run: (s: Storage) => R): R | null {
  try {
    return run(window.localStorage);
  } catch {
    return null;
  }
}

const outlineHint = (script: SelfTalkScript, step: SelfTalkStep): string =>
  step === 'words'
    ? script.wordsHint
    : step === 'reflect' && script.questions.length > 1
      ? T.reflect.several
      : T.outline[step].hint;

function CardRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-(--rs-line) pt-3">
      <p className={eyebrow}>{label}</p>
      <p className="mt-1 text-base whitespace-pre-wrap text-(--rs-ink)">{children}</p>
    </div>
  );
}

/** One question answered by choosing: a row of buttons, or a list for whole phrases. */
function Options({
  label,
  options,
  value,
  onPick,
  list = false,
}: {
  label: string;
  options: readonly { id: string; label: string }[];
  value: string | null;
  onPick: (id: string) => void;
  list?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className={list ? 'flex flex-col gap-2' : 'flex gap-2'}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => onPick(o.id)}
            className={cn(
              'min-h-12 rounded-2xl border px-4 py-2.5 text-base text-(--rs-ink) transition-colors',
              list ? 'flex w-full items-center justify-between gap-3 text-left' : 'flex-1',
              on
                ? 'border-(--rs-bronze) bg-(--rs-wash) font-medium'
                : 'border-(--rs-line) bg-(--rs-card) hover:border-(--rs-bronze)',
              focusRing,
            )}
          >
            {o.label}
            {list && on ? (
              <Check aria-hidden className="size-4 shrink-0 text-(--rs-bronze)" />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/** The message under an answer. Always there, so a screen reader hears it when the answer changes. */
function Message({ text }: { text: string | null | undefined }) {
  return <div aria-live="polite">{text ? <p className={softCard}>{text}</p> : null}</div>;
}

const messageFor = (
  options: readonly { id: string; message: string | null }[],
  id: string | null,
): string | null => options.find((o) => o.id === id)?.message || null;

function StepBody({
  step,
  script,
  answers,
  set,
  heading,
  onStop,
}: {
  step: SelfTalkStep;
  script: SelfTalkScript;
  answers: SelfTalkAnswers;
  set: (change: Partial<SelfTalkAnswers>) => void;
  heading: (text: string, className?: string) => React.ReactNode;
  onStop: () => void;
}) {
  const id = React.useId();
  switch (step) {
    case 'arrive':
      return (
        <>
          <p className={softCard}>{T.arrive.opener}</p>
          <div>
            <p className={eyebrow}>{T.outline.arrive.title}</p>
            {heading(T.arrive.heading, 'mt-2')}
          </div>
          <Options
            label={T.arrive.heading}
            options={T.levels}
            value={answers.arrive}
            onPick={(v) => set({ arrive: T.levels.find((l) => l.id === v)?.id ?? null })}
          />
          <p className={soft}>{T.arrive.note}</p>
        </>
      );
    case 'settle':
      return (
        <>
          <div>
            <p className={eyebrow}>{T.outline.settle.title}</p>
            {heading(T.settle.heading, 'mt-2')}
          </div>
          <div className="flex flex-col gap-3">
            <p className={eyebrow}>{T.settle.label}</p>
            <Options
              label={T.settle.label}
              options={T.settle.gestures}
              value={answers.gesture}
              onPick={(gesture) => set({ gesture })}
            />
          </div>
          <p className={softCard}>
            <strong className="font-semibold">{T.settle.cueLead}</strong> {T.settle.cue}
          </p>
          <button type="button" className={linkButton} onClick={onStop}>
            {T.settle.tooMuch}
          </button>
        </>
      );
    case 'words':
      return (
        <>
          {heading(T.words.kindness, 'text-2xl sm:text-2xl')}
          <div className="flex flex-col gap-3">
            <p className={eyebrow}>{T.words.title}</p>
            {script.mode === 'choose' ? (
              <p className="text-base text-(--rs-ink)">{T.words.choose}</p>
            ) : null}
            {offersYou(script) ? (
              <div className="flex items-center gap-3">
                <span className={soft}>{T.words.showAs}</span>
                <Options
                  label={T.words.showAs}
                  options={[
                    { id: 'i', label: T.words.i },
                    { id: 'you', label: T.words.you },
                  ]}
                  value={answers.asYou ? 'you' : 'i'}
                  onPick={(v) => set({ asYou: v === 'you' })}
                />
              </div>
            ) : null}
            {script.mode === 'choose' ? (
              <>
                <Options
                  list
                  label={T.words.choose}
                  options={script.phrases.map((p) => ({
                    id: p.id,
                    label: `“${phraseText(p, answers)}”`,
                  }))}
                  value={answers.phrase}
                  onPick={(phrase) => set({ phrase })}
                />
                <label className={soft} htmlFor={`${id}-own`}>
                  {T.words.ownLabel}
                </label>
                <input
                  id={`${id}-own`}
                  type="text"
                  maxLength={300}
                  autoComplete="off"
                  placeholder={T.words.ownPlaceholder}
                  value={answers.own}
                  onChange={(e) => {
                    const own = e.target.value;
                    // Writing chooses their own words; emptying the box un-chooses them.
                    set({
                      own,
                      phrase: own.trim()
                        ? OWN_PHRASE
                        : answers.phrase === OWN_PHRASE
                          ? null
                          : answers.phrase,
                    });
                  }}
                  className={cn(
                    field,
                    'mt-0',
                    answers.phrase === OWN_PHRASE && 'border-(--rs-bronze)',
                  )}
                />
              </>
            ) : (
              script.phrases.map((p) => (
                <blockquote key={p.id} className="rounded-2xl border border-(--rs-bronze) p-5">
                  {p.instead ? (
                    <p className={soft}>
                      {T.words.insteadOf} “{p.instead}”
                    </p>
                  ) : null}
                  <p className={quoteText}>
                    {p.instead ? `${T.words.try} ` : ''}“{phraseText(p, answers)}”
                  </p>
                </blockquote>
              ))
            )}
            <p className={soft}>{script.wordsNote}</p>
          </div>
        </>
      );
    case 'truth': {
      const gentler = answers.truth === 'not-yet' ? gentlerWords(script, answers) : [];
      return (
        <>
          <div>
            <p className={eyebrow}>{T.outline.truth.title}</p>
            {heading(T.truth.heading, 'mt-2')}
          </div>
          <Options
            label={T.truth.heading}
            options={T.truth.options}
            value={answers.truth}
            onPick={(truth) => set({ truth })}
          />
          <Message text={messageFor(T.truth.options, answers.truth)} />
          <div aria-live="polite" className="flex flex-col gap-3 empty:hidden">
            {gentler.length > 0 ? (
              <>
                <p className={soft}>{T.truth.gentler[script.mode]}</p>
                {gentler.map((g) => (
                  <p
                    key={g}
                    className={cn(
                      quoteText,
                      'rounded-2xl border border-dashed border-(--rs-bronze) p-5',
                    )}
                  >
                    “{g}”
                  </p>
                ))}
              </>
            ) : null}
          </div>
          <p className={soft}>{T.truth.note}</p>
        </>
      );
    }
    case 'body':
      return (
        <>
          <div>
            <p className={eyebrow}>{T.outline.body.title}</p>
            {heading(T.body.heading, 'mt-2')}
          </div>
          <Options
            label={T.body.heading}
            options={T.body.options}
            value={answers.body}
            onPick={(v) => set({ body: v })}
          />
          <Message text={messageFor(T.body.options, answers.body)} />
          <h2 className="font-heading text-xl font-medium text-(--rs-ink)">{T.body.nowLabel}</h2>
          <Options
            label={T.body.nowLabel}
            options={T.levels}
            value={answers.now}
            onPick={(v) => set({ now: T.levels.find((l) => l.id === v)?.id ?? null })}
          />
          <Message text={answers.now ? T.body.now[answers.now] : null} />
        </>
      );
    case 'reflect':
      return (
        <>
          <p className={eyebrow}>{T.outline.reflect.title}</p>
          {script.questions.map((question, i) => (
            <div key={question}>
              {i === 0 ? (
                heading(question, 'text-2xl sm:text-3xl')
              ) : (
                <h2 className="font-heading text-2xl font-medium text-(--rs-ink)">{question}</h2>
              )}
              <label className={cn(soft, 'mt-4 block')} htmlFor={`${id}-${i}`}>
                {T.reflect.label}
                <span className="sr-only">: {question}</span>
              </label>
              <textarea
                id={`${id}-${i}`}
                rows={3}
                maxLength={2000}
                placeholder={T.reflect.placeholder}
                value={answers.notes[i] ?? ''}
                onChange={(e) => {
                  const text = e.target.value;
                  set({
                    notes: script.questions.map((_, n) =>
                      n === i ? text : (answers.notes[n] ?? ''),
                    ),
                  });
                }}
                className={field}
              />
            </div>
          ))}
          <p className={soft}>{T.reflect.note}</p>
        </>
      );
  }
}

function PauseView({
  heading,
  onResume,
  onStop,
  onShorter,
}: {
  heading: React.ReactNode;
  onResume: () => void;
  onStop: () => void;
  onShorter: () => void;
}) {
  const [help, setHelp] = React.useState<string | null>(null);
  const p = T.pauseScreen;
  return (
    <>
      <div>
        <p className={cn(eyebrow, 'mb-2')}>{p.eyebrow}</p>
        {heading}
        <p className={cn(soft, 'mt-2')}>{p.sub}</p>
      </div>
      <div className="flex flex-col gap-3">
        <p className={eyebrow}>{p.label}</p>
        <Options list label={p.label} options={p.options} value={help} onPick={setHelp} />
        <Message text={messageFor(p.options, help)} />
      </div>
      <p className={soft}>{p.saved}</p>
      <p className={soft}>{p.support}</p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="button" className={primaryButton} onClick={onResume}>
          {p.resume}
        </button>
        <button type="button" className={outlineButton} onClick={onStop}>
          {p.stop}
        </button>
      </div>
      <button type="button" className={linkButton} onClick={onShorter}>
        {p.shorter}
      </button>
    </>
  );
}

/** "Save to My scripts": the member's journal, with its notice first when they have not seen it. */
function SaveScript({
  exercise,
  script,
  answers,
  journal,
}: {
  exercise: GuidedExercise;
  script: SelfTalkScript;
  answers: SelfTalkAnswers;
  journal: ExerciseJournalState;
}) {
  const [state, setState] = React.useState<'idle' | 'consent' | 'saving' | 'saved' | 'failed'>(
    'idle',
  );
  // One id per run, so a retried or double-tapped save can never create two entries.
  const entryId = React.useRef<string | null>(null);
  if (journal === 'off') return null;

  const save = async () => {
    setState('saving');
    entryId.current ??= crypto.randomUUID();
    try {
      await reflectionsApi.post('/api/v1/journal/entries', {
        id: entryId.current,
        ...selfTalkEntry(exercise, script, answers),
        status: 'saved',
        entryType: 'guided',
      });
      setState('saved');
    } catch {
      setState('failed');
    }
  };

  if (state === 'saved')
    return (
      <p role="status" className="text-sm text-(--rs-ink)">
        {SELF_TALK_SAVE_TEXT.saved}{' '}
        <NextLink href="/dashboard/reflections" className="underline underline-offset-4">
          {REFLECTION_JOURNAL_TEXT.open}
        </NextLink>
      </p>
    );
  if (state === 'consent')
    return (
      <div className="rounded-2xl border border-(--rs-line) bg-(--rs-card) p-5">
        <ConsentNotice
          version={JOURNAL_CONSENT_VERSION}
          onNotNow={() => setState('idle')}
          onAgreed={() => void save()}
        />
      </div>
    );
  return (
    <>
      <button
        type="button"
        className={primaryButton}
        disabled={state === 'saving'}
        onClick={() => (journal === 'consent' ? setState('consent') : void save())}
      >
        {state === 'saving' ? SELF_TALK_SAVE_TEXT.saving : SELF_TALK_SAVE_TEXT.save}
      </button>
      <div aria-live="polite" className={cn(soft, 'empty:hidden')}>
        {state === 'failed' ? SELF_TALK_SAVE_TEXT.failed : null}
      </div>
    </>
  );
}
