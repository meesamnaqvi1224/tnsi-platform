'use client';

import * as React from 'react';
import NextLink from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Pause } from 'lucide-react';
import { cn, Heading } from '@tnsi/ui';
import {
  backFrom,
  boldParts,
  chosenOptions,
  choiceMessage,
  chooseOption,
  emptyRitualKept,
  isPictureDone,
  isShown,
  keepFromScreen,
  keepToday,
  litLights,
  markPicture,
  movePicture,
  moveTo,
  newVisit,
  parseRitualKept,
  pauseVisit,
  pictureSpoken,
  pictureWords,
  placeAfterBegin,
  quoteLines,
  RITUAL_COLORS as C,
  RITUAL_INPUT_MAX,
  RITUAL_SHADES,
  RITUAL_TEXT as T,
  ritualButtons,
  ritualScreen,
  sceneHasSoftButton,
  screenHeading,
  switchToggle,
  wordOnCard,
  writtenAnswers,
  type GuidedExercise,
  type Ritual,
  type RitualAnswers,
  type RitualBlock,
  type RitualButton,
  type RitualHand,
  type RitualKept,
  type RitualPicture as Picture,
  type RitualScreen,
} from '@tnsi/core';
import { RitualPicture } from './ritual-picture';
import { recordExerciseCompletion } from '@/lib/record-exercise-completion';

const PRACTICES_HREF = '/dashboard/practices';

const focusRing = 'focus-visible:ring-2 focus-visible:ring-(--rt-gold) focus-visible:outline-none';
const primaryButton = cn(
  'flex min-h-14 w-full items-center justify-center rounded-2xl bg-(--rt-button) px-6 text-lg font-semibold text-(--rt-on-button) hover:brightness-110',
  focusRing,
  'focus-visible:ring-offset-2 focus-visible:ring-offset-(--rt-ground)',
);
const outlineButton = cn(
  'flex min-h-13 w-full items-center justify-center rounded-2xl border border-(--rt-border) px-6 text-base hover:border-(--rt-gold)',
  focusRing,
);
/** The main button as an outline, until it is the next thing to do. The same size: nothing moves. */
const quietButton = cn(outlineButton, 'min-h-14 text-lg font-semibold');
const linkButton = cn(
  'inline-flex min-h-11 w-fit items-center rounded-sm text-base text-(--rt-gold) underline underline-offset-4',
  focusRing,
);
const plainButton = cn('inline-flex min-h-11 items-center gap-1 rounded-sm text-base', focusRing);
const eyebrow = 'text-xs font-semibold tracking-[0.14em] text-(--rt-gold) uppercase';
const small = 'text-base leading-relaxed text-(--rt-soft)';
const serif = 'font-heading text-xl leading-snug sm:text-2xl sm:leading-snug';
const box = 'rounded-2xl bg-(--rt-box) px-4 py-3.5 text-base leading-relaxed';

/**
 * A ritual, screen by screen as in Caroline's design. The wording, the order of the screens and what
 * an answer changes come from `@tnsi/core`, shared with the app; this only draws them, in the
 * ritual's own dark colours whatever the site's theme. Reminders are phone notifications, so the
 * website does not offer them.
 *
 * What they choose and write stays in memory. Only what `keepFromScreen` names is kept, in this
 * browser, under the member's own id.
 */
export function RitualExperience({
  exercise,
  ritual,
  memberId,
}: {
  exercise: GuidedExercise;
  ritual: Ritual;
  memberId: string;
}) {
  const router = useRouter();
  const storageKey = `ritual.${memberId}.${exercise.slug}`;
  const [kept, setKept] = React.useState<RitualKept>(emptyRitualKept);
  const [visit, setVisit] = React.useState(() => newVisit(ritual, emptyRitualKept()));
  const headingRef = React.useRef<HTMLHeadingElement>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const recorded = React.useRef(false);

  // Read after the first paint, so the page the server sent and the first one drawn here match.
  React.useEffect(() => {
    const timer = setTimeout(() => {
      const raw = storage((s) => JSON.parse(s.getItem(storageKey) ?? 'null') as unknown);
      const found = parseRitualKept(raw, ritual, Date.now());
      setKept(found);
      setVisit(newVisit(ritual, found));
    }, 0);
    return () => clearTimeout(timer);
  }, [ritual, storageKey]);

  // Move focus to the new screen's heading so a keyboard or screen-reader user lands on it.
  const opened = React.useRef(false);
  React.useEffect(() => {
    if (opened.current) {
      scrollRef.current?.scrollTo(0, 0);
      headingRef.current?.focus();
    }
    opened.current = true;
  }, [visit.place, visit.paused]);

  const screen = visit.paused
    ? ritualScreen(ritual, 'pause')
    : (ritual.screens.find((s) => s.id === visit.place) ?? null);

  const store = (next: RitualKept) => {
    setKept(next);
    storage((s) => s.setItem(storageKey, JSON.stringify(next)));
  };
  /** Keeps what this screen may keep, before leaving it. */
  const keep = (change: Partial<RitualKept> = {}): RitualKept => {
    const next = {
      ...(screen ? keepFromScreen(ritual, screen, visit.answers, kept, now()) : kept),
      ...change,
    };
    store(next);
    return next;
  };
  const complete = () => {
    if (recorded.current) return;
    recorded.current = true;
    recordExerciseCompletion(exercise.slug);
  };
  const follow = (to: RitualButton['to'], clears?: string) => {
    if (to === 'resume') return setVisit((v) => ({ ...v, paused: false }));
    if (to === 'begin') {
      const next = placeAfterBegin(ritual, kept.seenWhy);
      keep({ seenWhy: true });
      return setVisit((v) => moveTo(ritual, v, next));
    }
    const latest = keep();
    if (to === 'start') {
      if (screen?.role === 'quick') complete();
      recorded.current = false;
      return setVisit(newVisit(ritual, latest));
    }
    if (ritual.screens.find((s) => s.id === to)?.role === 'finish') complete();
    setVisit((v) => moveTo(ritual, v, to, clears));
  };
  const back = () => {
    if (!visit.paused) keep();
    const before = backFrom(ritual, visit);
    if (before) setVisit(before);
    else router.push(PRACTICES_HREF);
  };
  const pause = () => setVisit((v) => pauseVisit(ritual, v));
  const setAnswers = (change: (a: RitualAnswers) => RitualAnswers) => {
    setVisit((v) => ({ ...v, answers: change(v.answers) }));
    // Today's word is kept as soon as they choose or type it.
    const today = keepToday(ritual, change(visit.answers), kept, new Date());
    if (today) store(today);
  };

  const shade = RITUAL_SHADES[screen?.shade ?? 0] ?? RITUAL_SHADES[0];
  const colours = {
    '--rt-ground': shade.background,
    '--rt-box': shade.box,
    '--rt-text': C.text,
    '--rt-soft': C.soft,
    '--rt-gold': C.gold,
    '--rt-button': C.button,
    '--rt-on-button': C.onButton,
    '--rt-border': C.border,
    '--rt-placeholder': C.placeholder,
    colorScheme: 'dark',
  } as React.CSSProperties;

  const heading = (text: string) => (
    <Heading
      as="h1"
      ref={headingRef}
      tabIndex={-1}
      className="font-heading mt-2 text-3xl leading-tight font-medium text-balance text-(--rt-text) outline-none sm:text-4xl"
    >
      {text}
    </Heading>
  );
  const buttons = screen ? ritualButtons(ritual, screen, visit.answers, false) : null;

  return (
    <div
      ref={scrollRef}
      style={colours}
      className="fixed inset-0 z-50 overflow-y-auto bg-(--rt-ground) text-(--rt-text) transition-colors duration-1000 motion-reduce:transition-none"
    >
      <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-5 pt-5 pb-8 sm:pt-7">
        <header className="flex min-h-11 items-center justify-between gap-4">
          <button type="button" className={plainButton} onClick={back}>
            <ChevronLeft aria-hidden className="size-5" />
            {T.back}
          </button>
          {screen === null && ritual.lookBack ? (
            <button
              type="button"
              className={linkButton}
              onClick={() => follow(ritualScreen(ritual, 'why').id)}
            >
              {T.whyThisHelps}
            </button>
          ) : screen?.role === 'step' ? (
            <div className="flex items-center gap-3">
              <span className="text-sm text-(--rt-soft)">
                {T.stepOf(screen.step!, ritual.outline.length)}
              </span>
              <button
                type="button"
                className={cn(
                  'inline-flex min-h-11 items-center gap-2 rounded-full border border-(--rt-border) px-4 text-base hover:border-(--rt-gold)',
                  focusRing,
                )}
                onClick={pause}
              >
                <Pause aria-hidden className="size-3.5 text-(--rt-gold)" />
                {T.pause}
              </button>
            </div>
          ) : null}
        </header>
        {screen?.role === 'step' ? (
          <div
            role="progressbar"
            aria-label="Progress"
            aria-valuemin={0}
            aria-valuemax={ritual.outline.length}
            aria-valuenow={screen.step!}
            className="mt-4 flex gap-1.5"
          >
            {ritual.outline.map((row, i) => (
              <span
                key={row.title}
                className={cn(
                  'h-1 flex-1 rounded-full',
                  i < screen.step! ? 'bg-(--rt-gold)' : 'bg-(--rt-border)',
                )}
              />
            ))}
          </div>
        ) : null}

        {screen === null ? (
          <main className="flex flex-1 flex-col gap-4 pt-6">
            <div>
              <p className={eyebrow}>{ritual.eyebrow}</p>
              {heading(exercise.title)}
              <p className="font-heading mt-2 text-xl italic">{ritual.tagline}</p>
              <p className={cn(small, 'mt-2')}>{ritual.useWhen}</p>
            </div>
            <p className={box}>
              <Bold text={ritual.intro} />
            </p>
            <ol className={cn(box, 'divide-y divide-(--rt-border) py-1')}>
              {ritual.outline.map((row, i) => (
                <li key={row.title} className="flex items-baseline gap-4 py-2.5">
                  <span aria-hidden className="w-3 font-semibold text-(--rt-gold)">
                    {i + 1}
                  </span>
                  <span className="flex-1">{row.title}</span>
                  <span className="text-sm text-(--rt-soft)">{row.time}</span>
                </li>
              ))}
            </ol>
            <div className="mt-auto flex flex-col gap-3 pt-6">
              <button type="button" className={primaryButton} onClick={() => follow('begin')}>
                {ritual.begin}
              </button>
              {ritual.short ? (
                <button
                  type="button"
                  className={outlineButton}
                  onClick={() => follow(ritualScreen(ritual, 'quick').id)}
                >
                  {ritual.short}
                </button>
              ) : null}
              <div className="flex flex-wrap justify-between gap-x-6">
                <button
                  type="button"
                  className={linkButton}
                  onClick={() =>
                    follow(ritualScreen(ritual, ritual.lookBack ? 'look-back' : 'why').id)
                  }
                >
                  {ritual.lookBack ?? T.whyThisHelps}
                </button>
                {ritual.link ? (
                  <button
                    type="button"
                    className={linkButton}
                    onClick={() => follow(ritual.link!.to)}
                  >
                    {ritual.link.text}
                  </button>
                ) : null}
              </div>
            </div>
          </main>
        ) : (
          <main className="flex flex-1 flex-col gap-5 pt-6">
            <div>
              <p className={eyebrow}>{screen.eyebrow}</p>
              {heading(screenHeading(screen, visit.answers))}
            </div>
            <Blocks
              key={screen.id}
              ritual={ritual}
              screen={screen}
              answers={visit.answers}
              setAnswers={setAnswers}
              onGo={(to) => follow(to)}
            />
            <div className="mt-auto flex flex-col gap-3 pt-6">
              {screen.note ? <p className="text-sm text-(--rt-soft)">{screen.note}</p> : null}
              {buttons?.main ? (
                <button
                  type="button"
                  className={buttons.quiet ? quietButton : primaryButton}
                  onClick={() => follow(buttons.main!.to, buttons.main!.clears)}
                >
                  {buttons.main.label}
                </button>
              ) : null}
              {buttons?.second ? (
                <button
                  type="button"
                  className={outlineButton}
                  onClick={() => follow(buttons.second!.to, buttons.second!.clears)}
                >
                  {buttons.second.label}
                </button>
              ) : null}
              {buttons?.canStop ? (
                <button type="button" className={linkButton} onClick={pause}>
                  {T.needToStop}
                </button>
              ) : null}
            </div>
          </main>
        )}
      </div>
    </div>
  );
}

const now = () => Date.now();

/** Browser storage can be switched off or full; the ritual works the same with nothing kept. */
function storage<R>(run: (s: Storage) => R): R | null {
  try {
    return run(window.localStorage);
  } catch {
    return null;
  }
}

const Bold = ({ text }: { text: string }) =>
  boldParts(text).map((p) =>
    p.bold ? (
      <strong key={p.text} className="font-semibold">
        {p.text}
      </strong>
    ) : (
      <React.Fragment key={p.text}>{p.text}</React.Fragment>
    ),
  );

const optionClass = (on: boolean) =>
  cn(
    'min-h-12 rounded-xl border px-3 py-2 text-center text-base transition-colors',
    on
      ? 'border-(--rt-gold) bg-(--rt-box) ring-1 ring-(--rt-gold) ring-inset'
      : 'border-(--rt-border) hover:border-(--rt-gold)',
    focusRing,
  );

/** Always there, so a screen reader hears the words when the answer changes them. */
const Message = ({ text }: { text: string | null }) => (
  <div aria-live="polite" className="empty:hidden">
    {text ? <p className={box}>{text}</p> : null}
  </div>
);

function Blocks({
  ritual,
  screen,
  answers,
  setAnswers,
  onGo,
}: {
  ritual: Ritual;
  screen: RitualScreen;
  answers: RitualAnswers;
  setAnswers: (change: (a: RitualAnswers) => RitualAnswers) => void;
  onGo: (to: string) => void;
}) {
  const uid = React.useId();
  // What a finger is doing to the picture just now, which can change the words under it.
  const [hand, setHand] = React.useState<RitualHand>(null);
  const [spoken, setSpoken] = React.useState('');
  const move = (picture: Picture, mark?: string) => {
    setHand(null);
    setAnswers((a) => movePicture(picture, a, mark));
    setSpoken(pictureSpoken(ritual, screen, picture, movePicture(picture, answers, mark)));
  };
  const field = (b: Extract<RitualBlock, { type: 'input' }>) => ({
    id: `${uid}-${b.id}`,
    autoComplete: 'off',
    placeholder: b.placeholder ?? undefined,
    value: answers[b.id] ?? '',
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { value } = e.target;
      setAnswers((a) => ({ ...a, [b.id]: value }));
    },
    className: cn(
      'mt-2 w-full rounded-2xl border border-(--rt-border) bg-(--rt-box) p-4 text-base text-(--rt-text) placeholder:text-(--rt-placeholder)',
      focusRing,
    ),
  });
  const draw = (b: RitualBlock) => {
    switch (b.type) {
      case 'text':
        return (
          <p className={b.size === 'large' ? serif : small}>
            <Bold text={b.text} />
          </p>
        );
      case 'label':
        return <p className="-mb-2 text-base font-semibold">{b.text}</p>;
      case 'quote':
        return (
          <blockquote
            aria-live="polite"
            className="font-heading flex flex-col gap-3 rounded-2xl border border-(--rt-gold) p-5 text-2xl leading-snug italic"
          >
            {quoteLines(ritual, b.lines, answers).map((line) => (
              <p key={line}>{line}</p>
            ))}
          </blockquote>
        );
      case 'line':
        return <p className={goldLine}>{b.text}</p>;
      case 'link': {
        const [before, after] = b.text.split(b.name);
        return (
          <p className={goldLine}>
            {before}
            <NextLink
              href={`/dashboard/practices/exercise/${b.slug}`}
              className={cn('rounded-sm underline underline-offset-4', focusRing)}
            >
              {b.name}
            </NextLink>
            {after}
          </p>
        );
      }
      case 'notice':
        return (
          <p className="rounded-2xl border border-(--rt-gold) px-4 py-3.5 text-base leading-relaxed whitespace-pre-line">
            <Bold text={b.text} />
          </p>
        );
      case 'reason':
        return (
          <p className="text-base leading-relaxed text-(--rt-gold)">
            <strong className="font-semibold">{T.whyThisStep}</strong> {b.text}
          </p>
        );
      case 'card':
        return (
          <div className="rounded-2xl border border-(--rt-gold) px-4 py-3.5">
            <p className="text-sm font-semibold text-(--rt-gold)">{b.name}</p>
            <p className={serif}>
              <Bold text={b.text} />
            </p>
          </div>
        );
      case 'picture':
        return (
          <>
            <RitualPicture
              picture={b}
              answers={answers}
              lit={litLights(ritual, b, answers)}
              word={wordOnCard(ritual, b, answers)}
              onHand={setHand}
              onMark={(mark) => setAnswers((a) => markPicture(b, a, mark))}
              onDone={(mark) => move(b, mark)}
            />
            <p aria-live="polite" className="sr-only">
              {spoken}
            </p>
          </>
        );
      case 'guide': {
        const picture = screen.blocks.find(
          (x): x is Picture => x.type === 'picture' && x.id === b.picture,
        );
        if (!picture) return null;
        const { text, button } = pictureWords(picture, answers, hand);
        const plain = isPictureDone(picture, answers) || sceneHasSoftButton(picture.scene);
        return (
          <>
            {text ? <p className={cn(serif, 'whitespace-pre-line')}>{text}</p> : null}
            {button ? (
              <button
                type="button"
                className={cn(plain ? outlineButton : primaryButton, 'min-h-14 text-base')}
                onClick={() => move(picture)}
              >
                {button}
              </button>
            ) : null}
          </>
        );
      }
      case 'points': {
        const List = b.numbered ? 'ol' : 'ul';
        return (
          <div className={b.text ? box : 'text-base leading-relaxed'}>
            {b.text ? <p className="mb-2 font-semibold text-(--rt-gold)">{b.text}</p> : null}
            <List
              className={cn(
                'flex flex-col pl-5',
                b.text ? 'gap-1.5' : 'gap-3',
                b.numbered
                  ? 'list-decimal marker:font-semibold marker:text-(--rt-gold)'
                  : 'list-disc',
              )}
            >
              {b.lines.map((line) => (
                <li key={line} className="pl-1 whitespace-pre-line">
                  <Bold text={line} />
                </li>
              ))}
            </List>
          </div>
        );
      }
      case 'button':
        return (
          <button type="button" className={outlineButton} onClick={() => onGo(b.to)}>
            {b.text}
          </button>
        );
      case 'choice':
        return (
          <div className="flex flex-col gap-3">
            {b.text ? <p className="text-base font-semibold">{b.text}</p> : null}
            <div
              role="group"
              aria-label={b.text ?? screen.heading}
              className={cn(
                'grid gap-2.5',
                b.columns === 3 ? 'grid-cols-3' : b.columns === 2 ? 'grid-cols-2' : 'grid-cols-1',
              )}
            >
              {b.options.map((o) => {
                const on = chosenOptions(b, answers).includes(o);
                return (
                  <button
                    key={o.id}
                    type="button"
                    aria-pressed={on}
                    className={optionClass(on)}
                    onClick={() => setAnswers((a) => chooseOption(screen, a, b.id, o.id))}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
            <Message text={choiceMessage(b, answers)} />
          </div>
        );
      case 'toggle': {
        const on = !!answers[b.id];
        return (
          <div className="flex flex-col gap-3">
            <button
              type="button"
              aria-pressed={on}
              className={cn(optionClass(on), 'w-full sm:w-fit sm:px-6')}
              onClick={() => setAnswers((a) => switchToggle(a, b.id))}
            >
              {b.text}
            </button>
            <Message text={on ? b.message : null} />
          </div>
        );
      }
      case 'input':
        return (
          <div>
            <label htmlFor={`${uid}-${b.id}`} className="text-base font-semibold">
              {b.text}
            </label>
            {b.max ? (
              <input type="text" maxLength={b.max} {...field(b)} />
            ) : (
              <textarea rows={2} maxLength={RITUAL_INPUT_MAX} {...field(b)} />
            )}
          </div>
        );
      case 'counts':
        return (
          <div className="flex gap-2.5">
            {b.items
              .filter((i) => isShown(i.when, answers))
              .map((i) => (
                <p
                  key={i.label}
                  className="flex flex-1 flex-col items-center rounded-2xl bg-(--rt-box) px-2 py-3 text-center"
                >
                  <span>{i.label}</span>
                  <span className="font-heading text-3xl text-(--rt-gold)">{i.number}</span>
                  <span className="text-sm text-(--rt-soft)">{i.note}</span>
                </p>
              ))}
          </div>
        );
      case 'answers': {
        const written = writtenAnswers(ritual, b.ids, answers);
        return written.length > 0 ? (
          <dl className="flex flex-col gap-3 rounded-2xl border border-(--rt-gold) p-5">
            {written.map((w) => (
              <div key={w.id}>
                <dt className="font-semibold text-(--rt-gold)">{w.label}</dt>
                <dd className="mt-1 break-words whitespace-pre-wrap">{w.value}</dd>
              </div>
            ))}
          </dl>
        ) : null;
      }
    }
  };
  return screen.blocks.map((b, i) =>
    isShown(b.when, answers) ? <React.Fragment key={i}>{draw(b)}</React.Fragment> : null,
  );
}

const goldLine =
  'border-t-2 border-(--rt-button) pt-4 font-heading text-xl leading-snug text-(--rt-gold) italic';
