/**
 * Reminders for a ritual with a morning and an evening part (Daily Mantra / Mirror Work): one of each,
 * on the days they choose, for four weeks. The evening one is sent only once the morning is done, and
 * neither is sent when its part is done already. Pure, like ./ritual-reminders, which calls it.
 */
import type { PlannedReminder } from './ritual-reminders';
import {
  at,
  dayFrom,
  daysBetween,
  isDay,
  isReminderTime,
  isWeekend,
  localDay,
  parseWords,
  record,
  str,
  type ReminderWords,
} from './ritual-shared';

/** `label` and `note` are by its time box; the rest is the reminder. */
type Part = ReminderWords & { label: string; note: string | null; at: string };

export type RitualCircle = {
  evening: Part;
  morning: Part;
  days: { text: string; options: { id: string; label: string; weekdaysOnly: boolean }[] };
  /** `minutes`: sent once more this long after; `null`: not again. */
  again: { text: string; options: { id: string; label: string; minutes: number | null }[] };
  /** The small line under the choices. */
  text: string;
  forDays: number;
  /** The morning after a day that was missed. */
  missedDay: ReminderWords;
  /** Once, when the last day has passed. */
  ended: { title: string; body: string };
};

export type SavedCircle = {
  evening: string;
  morning: string;
  days: string;
  again: string;
  /** The first morning with a reminder. */
  from: string;
  /** The last day they did the evening part. */
  evened: string | null;
};
export type CircleChoice = Pick<SavedCircle, 'evening' | 'morning' | 'days' | 'again'>;

function parsePart(v: unknown): Part | null {
  const p = record(v);
  const words = p && parseWords(p);
  const label = str(p?.label, 40);
  return words && label && isReminderTime(p?.at)
    ? { ...words, label, note: str(p.note, 60), at: p.at }
    : null;
}

function parseOptions<T>(
  v: unknown,
  more: (o: Record<string, unknown>) => T,
): { text: string; options: ({ id: string; label: string } & T)[] } | null {
  const q = record(v);
  const text = str(q?.text, 80);
  if (!q || !text || !Array.isArray(q.options) || q.options.length === 0) return null;
  const options: ({ id: string; label: string } & T)[] = [];
  for (const x of q.options) {
    const o = record(x);
    const id = str(o?.id, 60);
    const label = str(o?.label, 80);
    if (!o || !id || !label) return null;
    options.push({ id, label, ...more(o) });
  }
  return { text, options };
}

/** `undefined`: it is there, but something is missing. */
export function parseCircle(v: unknown): RitualCircle | null | undefined {
  if (v === undefined || v === null) return null;
  const c = record(v);
  const evening = parsePart(c?.evening);
  const morning = parsePart(c?.morning);
  const days = parseOptions(c?.days, (o) => ({ weekdaysOnly: o.weekdaysOnly === true }));
  const again = parseOptions(c?.again, (o) => ({
    minutes: typeof o.minutes === 'number' && o.minutes > 0 ? Math.floor(o.minutes) : null,
  }));
  const text = str(c?.text);
  const forDays = typeof c?.forDays === 'number' && c.forDays > 0 ? Math.floor(c.forDays) : null;
  const missed = record(c?.missedDay);
  const missedDay = missed && parseWords(missed);
  const end = record(c?.ended);
  const title = str(end?.title, 80);
  const body = str(end?.body, 160);
  if (!evening || !morning || !days || !again || !text || !forDays) return undefined;
  if (!missedDay || !title || !body) return undefined;
  return { evening, morning, days, again, text, forDays, missedDay, ended: { title, body } };
}

export function parseSavedCircle(v: unknown, circle: RitualCircle | null): SavedCircle | null {
  const s = record(v);
  if (!s || !circle) return null;
  const days = circle.days.options.find((o) => o.id === s.days)?.id;
  const again = circle.again.options.find((o) => o.id === s.again)?.id;
  if (!days || !again || !isReminderTime(s.evening) || !isReminderTime(s.morning)) return null;
  if (!isDay(s.from)) return null;
  const evened = isDay(s.evened) ? s.evened : null;
  return { evening: s.evening, morning: s.morning, days, again, from: s.from, evened };
}

/** The times and choices on the screen: theirs, or the ones it suggests. */
export const circleChoice = (circle: RitualCircle, saved: SavedCircle | null): CircleChoice => ({
  evening: saved?.evening ?? circle.evening.at,
  morning: saved?.morning ?? circle.morning.at,
  days: saved?.days ?? circle.days.options[0]!.id,
  again: saved?.again ?? circle.again.options[0]!.id,
});

const onDay = (circle: RitualCircle, saved: Pick<SavedCircle, 'days'>, day: Date): boolean =>
  !(circle.days.options.find((o) => o.id === saved.days)?.weekdaysOnly && isWeekend(day));

/** Saving starts the four weeks: from the first morning still to come. */
export function saveCircle(
  circle: RitualCircle,
  choice: CircleChoice,
  now: Date,
  done: string | null,
  before: SavedCircle | null,
): SavedCircle {
  let first = done === localDay(now) ? 1 : 0;
  while (at(now, first, choice.morning) <= now || !onDay(circle, choice, at(now, first, '00:00'))) {
    first++;
  }
  const from = localDay(at(now, first, '00:00'));
  return { ...choice, from, evened: before?.evened ?? null };
}

const isOver = (circle: RitualCircle, saved: SavedCircle, day: string): boolean =>
  daysBetween(saved.from, day) >= circle.forDays;

/** The mornings since the last one they did. As many have been missed before each as its place here. */
const morningsSince = (circle: RitualCircle, saved: SavedCircle, done: string | null): Date[] =>
  Array.from({ length: circle.forDays }, (_, i) => at(dayFrom(saved.from), i, '00:00')).filter(
    (day) => onDay(circle, saved, day) && localDay(day) > (done ?? ''),
  );

/** The evening part is waiting: the morning was done today, and the evening not yet. */
const eveningIsOpen = (
  circle: RitualCircle,
  saved: SavedCircle,
  done: string | null,
  now: Date,
): boolean => {
  const today = localDay(now);
  return (
    done === today &&
    saved.evened !== today &&
    onDay(circle, saved, now) &&
    !isOver(circle, saved, today)
  );
};

const ASK_AFTER = 3;

export function plannedCircle(
  circle: RitualCircle,
  missed: ReminderWords,
  saved: SavedCircle,
  done: string | null,
  now: Date,
): PlannedReminder[] {
  const planned: PlannedReminder[] = [];
  const minutes = circle.again.options.find((o) => o.id === saved.again)?.minutes ?? null;
  const add = (
    id: string,
    { title, body }: { title: string; body: string },
    opens: PlannedReminder['opens'],
    when: Date,
    twice: boolean,
  ) => {
    const times = twice && minutes ? [0, minutes] : [0];
    for (const later of times) {
      const sent = new Date(when.getTime() + later * 60_000);
      if (sent <= now) continue;
      const trigger = { type: 'date' as const, at: sent };
      planned.push({ id: later ? `${id}-again` : id, title, body, opens, trigger });
    }
  };
  if (eveningIsOpen(circle, saved, done, now)) {
    add(`evening-${localDay(now)}`, circle.evening, 'look-back', at(now, 0, saved.evening), true);
  }
  morningsSince(circle, saved, done).forEach((day, before) => {
    const asks = before === ASK_AFTER;
    const words = asks ? missed : before > 0 ? circle.missedDay : circle.morning;
    const when = at(day, 0, saved.morning);
    add(`morning-${localDay(day)}`, words, asks ? 'reminders' : 'begin', when, !asks);
  });
  const end = at(dayFrom(saved.from), circle.forDays, saved.morning);
  add('ended', circle.ended, 'reminders', end, false);
  return planned;
}

/** What to show as waiting on the app's first screen when the phone may not send reminders. */
export function circleWaiting(
  circle: RitualCircle,
  saved: SavedCircle,
  done: string | null,
  now: Date,
): { title: string; body: string; opens: 'begin' | 'look-back' } | null {
  const today = localDay(now);
  if (eveningIsOpen(circle, saved, done, now) && at(now, 0, saved.evening) <= now) {
    return { title: circle.evening.title, body: circle.evening.body, opens: 'look-back' };
  }
  const isDue =
    done !== today &&
    today >= saved.from &&
    !isOver(circle, saved, today) &&
    onDay(circle, saved, now) &&
    at(now, 0, saved.morning) <= now;
  return isDue ? { title: circle.morning.title, body: circle.morning.body, opens: 'begin' } : null;
}

/** The next morning reminder after today, and how many days away it is. */
export function nextMorning(
  circle: RitualCircle,
  saved: SavedCircle,
  now: Date,
): { day: Date; tomorrow: boolean } | null {
  const day = morningsSince(circle, saved, localDay(now))[0];
  return day ? { day, tomorrow: daysBetween(localDay(now), localDay(day)) === 1 } : null;
}

/** The reminders as they will arrive, for "How you'll be invited back". */
export function circleCards(
  circle: RitualCircle,
  missed: ReminderWords,
  saved: SavedCircle,
  done: string | null,
  now: Date,
): (ReminderWords & { at: string })[] {
  const tonight = eveningIsOpen(circle, saved, done, now) && at(now, 0, saved.evening) > now;
  const tomorrow = nextMorning(circle, saved, now)?.tomorrow && saved.from !== localDay(now);
  const { evening, morning } = circle;
  return [
    { ...evening, heading: tonight ? evening.heading : evening.label, at: saved.evening },
    { ...morning, heading: tomorrow ? morning.heading : morning.label, at: saved.morning },
    { ...circle.missedDay, at: saved.morning },
    { ...missed, at: saved.morning },
  ];
}
