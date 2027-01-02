/**
 * A ritual's reminders: the choices on "Your reminders", and exactly which notifications they turn
 * into. Pure, so the rules in Caroline's document can be tested without a phone. The app asks
 * `plannedReminders` what should be waiting and gives that to the phone; nothing is sent from a server.
 *
 * The words never name the ritual or say what it is for. All times are the phone's local time.
 */

import {
  parseCircle,
  parseSavedCircle,
  plannedCircle,
  saveCircle,
  type CircleChoice,
  type RitualCircle,
  type SavedCircle,
} from './ritual-circle';
import {
  at,
  dayFrom,
  isDay,
  isReminderTime,
  isWeekend,
  localDay,
  pad,
  parseWords,
  record,
  str,
  type Raw,
  type ReminderWords,
} from './ritual-shared';

export { isReminderTime, localDay } from './ritual-shared';

export type RitualReminderTime = {
  label: string;
  at: string;
  /** A small line under the label. */
  note: string | null;
};

export type RitualDailyOption = {
  id: string;
  label: string;
  message: string | null;
  /** None: "No thank you". */
  times: RitualReminderTime[];
  weekdaysOnly: boolean;
  /** How often: every day, the day of the week or month they saved it on, or once on a date they pick. */
  every: 'day' | 'week' | 'month' | 'date';
  /** Monthly on the first day of each month, whenever they save it. */
  firstOfMonth: boolean;
  /** Its name on "How you'll be invited back", where it is not the same for every option. */
  heading: string | null;
  /** Weekly, on a day they choose, starting with this one (0 is Sunday). `null`: the day they saved it. */
  weekday: number | null;
};

export type RitualLookBackOption = {
  id: string;
  label: string;
  message: string | null;
  /** `null`: "No thank you". */
  time: RitualReminderTime | null;
  /** `chosen`: they pick the date. `later`: `inDays` after the day they save it. */
  day: 'today' | 'tomorrow' | 'chosen' | 'later';
  inDays: number | null;
  /** "Today" when that time has gone: another option (its time, the next morning), or the same time the next day. */
  ifPassed: string | null;
  /** This many minutes after the moment they set, or after they save, in place of a time of day. */
  minutes: number | null;
  /** Its name when the thing they are looking back on is a day later (`laterWhen`). */
  laterLabel: string | null;
  /** Only ever used as another option's `ifPassed`, so never offered. */
  hidden: boolean;
  heading: string | null;
  title: string | null;
  body: string | null;
};

type Words = ReminderWords;

/** Something coming up, on a day and at a time they set: one reminder before it, and one after. */
export type RitualMoment = {
  text: string;
  /** The words in the box until they choose. */
  start: string | null;
  /** `asks`: the choice that shows the day and the time. */
  options: { id: string; label: string; message: string | null; asks: boolean }[];
  dayLabel: string;
  timeLabel: string;
  /** The chosen option's words go under the time's name, and the start words in a box. */
  boxed: boolean;
  before: Words & { minutes: number; opens: 'start' | 'begin' | 'quick' };
  after: (Words & { minutes: number }) | null;
};

export type RitualReminders = {
  /** The screen's own heading, and the words in the box at the end of it. */
  heading: string | null;
  note: string | null;
  /** The small lines above the button here, and on "How you'll be invited back". */
  footnote: string | null;
  setNote: string | null;
  moment: RitualMoment | null;
  daily: Words & {
    /** No question: one time that is always there, with this under its name. */
    fixed: string | null;
    /** Not sent on a day they have already finished the ritual. */
    skipIfDone: boolean;
    text: string;
    /** The words in the box before they choose; `null` when there is no box. */
    start: string | null;
    opens: 'start' | 'quick';
    /** Stops after this many days; `null` carries on until they stop it. */
    forDays: number | null;
    options: RitualDailyOption[];
  };
  /** The reminder that is sent once. It opens the look-back, or the short version of the ritual. */
  lookBack: {
    text: string;
    /** The words in the box before they choose; `null` when there is no box. */
    start: string | null;
    opens: 'look-back' | 'quick';
    /** Asked before the daily one. */
    first: boolean;
    /** The answer that puts what they are looking back on a day later, e.g. "when=tomorrow". */
    laterWhen: { choice: string; option: string } | null;
    options: RitualLookBackOption[];
  };
  missed: Words;
  /** A morning and an evening one, in place of all of these. */
  circle: RitualCircle | null;
  /** The finish offers "Set my reminders" only until they are set. */
  askOnce: boolean;
};

/* ------------------------------------------------------------------ parsing */

const isWeekday = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 6;

function parseTime(v: unknown): RitualReminderTime | null {
  const t = record(v);
  const label = str(t?.label, 40);
  return t && label && isReminderTime(t.at) ? { label, at: t.at, note: str(t.note, 60) } : null;
}

const noWords: Words = { heading: '', title: '', body: '' };

/** `undefined`: it is there, but something is missing. */
function parseMoment(v: unknown): RitualMoment | null | undefined {
  if (v === undefined || v === null) return null;
  const m = record(v);
  const b = record(m?.before);
  const a = record(m?.after);
  const text = str(m?.text, 80);
  const dayLabel = str(m?.dayLabel, 40);
  const timeLabel = str(m?.timeLabel, 40);
  const before = b && parseWords(b);
  const after = a && parseWords(a);
  const minutes = (x: Raw | null) =>
    typeof x?.minutes === 'number' && x.minutes > 0 ? Math.floor(x.minutes) : null;
  const options = (Array.isArray(m?.options) ? m.options : []).flatMap((x) => {
    const o = record(x);
    const id = str(o?.id, 40);
    const label = str(o?.label, 80);
    return o && id && label ? [{ id, label, message: str(o.message), asks: o.asks === true }] : [];
  });
  const beforeMinutes = minutes(b);
  const afterMinutes = minutes(a);
  if (!m || !text || !dayLabel || !timeLabel || !before || !beforeMinutes) return undefined;
  if (options.length < 2 || !options.some((o) => o.asks)) return undefined;
  if (m.after && !(after && afterMinutes)) return undefined;
  return {
    text,
    start: str(m.start),
    options,
    dayLabel,
    timeLabel,
    boxed: m.boxed === true,
    before: {
      ...before,
      minutes: beforeMinutes,
      opens: b?.opens === 'quick' || b?.opens === 'begin' ? b.opens : 'start',
    },
    after: after && afterMinutes ? { ...after, minutes: afterMinutes } : null,
  };
}

export function parseRitualReminders(raw: unknown): RitualReminders | null {
  const r = record(raw);
  const d = record(r?.daily);
  const l = record(r?.lookBack);
  const m = record(r?.missed);
  const moment = parseMoment(r?.moment);
  const circle = parseCircle(r?.circle);
  if (moment === undefined || circle === undefined) return null;
  // A ritual may have only some of these. The parts it does not have are empty, and never shown.
  const hasDaily = !!d;
  const hasLook = !!l;
  if (!hasDaily && !hasLook && !moment && !circle) return null;
  const fixed = str(d?.fixed, 80);
  const dailyWords = d ? parseWords(d) : noWords;
  const missed = m ? parseWords(m) : hasDaily || circle ? null : noWords;
  const dailyText = d ? str(d.text, 80) : ' ';
  const dailyStart = str(d?.start);
  const lookText = l ? str(l.text, 80) : ' ';
  const lookStart = str(l?.start);
  if (!dailyWords || !missed || !dailyText || !lookText) return null;
  if ((d && !Array.isArray(d.options)) || (l && !Array.isArray(l.options))) return null;

  const dailyOptions: RitualDailyOption[] = [];
  for (const v of (d?.options ?? []) as unknown[]) {
    const o = record(v);
    const id = str(o?.id, 40);
    const label = str(o?.label, 80);
    if (!o || !id || !label) return null;
    const times: RitualReminderTime[] = [];
    for (const t of Array.isArray(o.times) ? o.times : []) {
      const time = parseTime(t);
      if (!time) return null;
      times.push(time);
    }
    dailyOptions.push({
      id,
      label,
      message: str(o.message),
      times,
      weekdaysOnly: o.weekdaysOnly === true,
      every: o.every === 'week' || o.every === 'month' || o.every === 'date' ? o.every : 'day',
      firstOfMonth: o.every === 'month' && o.firstOfMonth === true,
      heading: str(o.heading, 80),
      weekday: o.every === 'week' && isWeekday(o.weekday) ? o.weekday : null,
    });
  }

  const lookOptions: RitualLookBackOption[] = [];
  for (const v of (l?.options ?? []) as unknown[]) {
    const o = record(v);
    const id = str(o?.id, 40);
    const label = str(o?.label, 80);
    if (!o || !id || !label) return null;
    const time = o.at ? parseTime({ label: o.timeLabel, at: o.at, note: o.timeNote }) : null;
    const minutes = !time && typeof o.minutes === 'number' && o.minutes > 0 ? o.minutes : null;
    const words = time || minutes ? parseWords(o) : null;
    if ((o.at && !time) || ((time || minutes) && !words)) return null;
    const inDays = typeof o.inDays === 'number' && o.inDays >= 1 ? Math.floor(o.inDays) : null;
    lookOptions.push({
      id,
      label,
      message: str(o.message),
      time,
      day: inDays ? 'later' : o.day === 'tomorrow' || o.day === 'chosen' ? o.day : 'today',
      inDays,
      ifPassed: str(o.ifPassed, 40),
      minutes,
      laterLabel: str(o.laterLabel, 80),
      hidden: o.hidden === true,
      heading: words?.heading ?? null,
      title: words?.title ?? null,
      body: words?.body ?? null,
    });
  }
  if (lookOptions.some((o) => o.ifPassed && !lookOptions.find((x) => x.id === o.ifPassed)?.time)) {
    return null;
  }
  const laterWhen = /^([a-z0-9-]{1,40})=([a-z0-9-]{1,40})$/.exec(str(l?.laterWhen, 90) ?? '');
  if (l?.laterWhen && !laterWhen) return null;
  const forDays = typeof d?.forDays === 'number' && d.forDays > 0 ? Math.floor(d.forDays) : null;
  if (fixed && !(dailyOptions.length === 1 && dailyOptions[0]!.times.length === 1)) return null;
  return {
    heading: str(r?.heading, 120),
    note: str(r?.note),
    footnote: str(r?.footnote),
    setNote: str(r?.setNote),
    moment,
    daily: {
      ...dailyWords,
      fixed,
      skipIfDone: d?.skipIfDone === true,
      text: dailyText,
      start: dailyStart,
      opens: d?.opens === 'quick' ? 'quick' : 'start',
      forDays,
      options: dailyOptions,
    },
    lookBack: {
      text: lookText,
      start: lookStart,
      opens: l?.opens === 'quick' ? 'quick' : 'look-back',
      first: l?.first === true,
      laterWhen: laterWhen && { choice: laterWhen[1]!, option: laterWhen[2]! },
      options: lookOptions,
    },
    missed,
    circle,
    askOnce: r?.askOnce === true,
  };
}

/* ------------------------------------------------------- what they have chosen */

/** The "Your reminders" screen as they fill it in. `null`: nothing chosen yet. */
export type RitualReminderChoice = {
  daily: string | null;
  /** The daily times, in the order of the option's boxes. */
  times: string[];
  /** The day of the week, where they choose one. */
  weekday: number | null;
  /** The date they picked (YYYY-MM-DD), where it is sent once on a date of their own. */
  dailyDay: string | null;
  lookBack: string | null;
  lookBackAt: string | null;
  /** The date they picked (YYYY-MM-DD), for a day of their own choosing. */
  lookBackDay: string | null;
  /** The moment coming up: their answer, and the day and time, empty until they set them. */
  moment: string | null;
  momentDay: string | null;
  momentAt: string | null;
};

export const emptyReminderChoice = (): RitualReminderChoice => ({
  daily: null,
  times: [],
  weekday: null,
  dailyDay: null,
  lookBack: null,
  lookBackAt: null,
  lookBackDay: null,
  moment: null,
  momentDay: null,
  momentAt: null,
});

export function chooseDaily(
  reminders: RitualReminders,
  choice: RitualReminderChoice,
  id: string,
): RitualReminderChoice {
  const option = reminders.daily.options.find((o) => o.id === id);
  if (!option || choice.daily === id) return choice;
  const { times, weekday } = option;
  return { ...choice, daily: id, times: times.map((t) => t.at), weekday, dailyDay: null };
}

export function chooseLookBack(
  reminders: RitualReminders,
  choice: RitualReminderChoice,
  id: string,
): RitualReminderChoice {
  const option = reminders.lookBack.options.find((o) => o.id === id);
  if (!option || choice.lookBack === id) return choice;
  return { ...choice, lookBack: id, lookBackAt: option.time?.at ?? null, lookBackDay: null };
}

const dayAfter = (now: Date, days: number) => localDay(at(now, days, '00:00'));

/**
 * The reminders as they are offered just now. Where what they are looking back on is tomorrow, the
 * look-back's choices say so and come a day later. Opened again after leaving the ritual, the date of
 * the reminder that is waiting says which it was.
 */
export function remindersFor(
  reminders: RitualReminders,
  answers: Record<string, string>,
  saved: SavedReminders | null,
  now: Date,
): RitualReminders {
  const { laterWhen, options } = reminders.lookBack;
  if (!laterWhen) return reminders;
  const usual = (o: RitualLookBackOption) => (o.day === 'today' ? 0 : 1);
  const waiting = options.find((o) => o.id === saved?.lookBack?.option && o.time);
  const later = answers[laterWhen.choice]
    ? answers[laterWhen.choice] === laterWhen.option
    : !!waiting &&
      saved!.lookBack!.shown === waiting.id &&
      localDay(new Date(saved!.lookBack!.at)) === dayAfter(now, usual(waiting) + 1);
  if (!later) return reminders;
  return {
    ...reminders,
    lookBack: {
      ...reminders.lookBack,
      options: options.map((o) =>
        o.time && o.laterLabel
          ? { ...o, label: o.laterLabel, day: 'later', inDays: usual(o) + 1, ifPassed: null }
          : o,
      ),
    },
  };
}

/** They said yes to a moment coming up, so the day and the time show. */
export const asksForMoment = (reminders: RitualReminders, choice: RitualReminderChoice): boolean =>
  !!reminders.moment?.options.find((o) => o.id === choice.moment)?.asks;

export type ReminderProblem = 'pickDate' | 'pickMoment' | 'pickLater';

/** What has to be put right before saving: no date picked yet, or a time that has gone. */
export function reminderProblem(
  reminders: RitualReminders,
  choice: RitualReminderChoice,
  now: Date,
): ReminderProblem | null {
  if (asksForMoment(reminders, choice)) {
    if (!choice.momentDay || !choice.momentAt) return 'pickMoment';
    if (at(dayFrom(choice.momentDay), 0, choice.momentAt) <= now) return 'pickLater';
  }
  const picked = (day: string | null, time: string): ReminderProblem | null =>
    !day ? 'pickDate' : at(dayFrom(day), 0, time) > now ? null : 'pickLater';
  const option = reminders.lookBack.options.find((o) => o.id === choice.lookBack);
  const once =
    option?.day === 'chosen' && option.time
      ? picked(choice.lookBackDay, choice.lookBackAt ?? option.time.at)
      : null;
  if (once) return once;
  const daily = reminders.daily.options.find((o) => o.id === choice.daily);
  return isOnDate(daily) ? picked(choice.dailyDay, choice.times[0] ?? daily.times[0]!.at) : null;
}

/** Sent once, on a date they pick. */
export const isOnDate = (
  option: RitualDailyOption | undefined,
): option is RitualDailyOption & { every: 'date' } =>
  option?.every === 'date' && option.times.length > 0;

/** What is kept on the phone once they tap "Save my reminders". No words of theirs are in it. */
export type SavedReminders = {
  daily: { option: string; times: string[]; from: string } | null;
  /** `shown` is the option whose words are used: the morning's when this evening had already passed. */
  lookBack: { option: string; shown: string; at: number } | null;
  /** When the thing they are getting ready for is, and whether they have looked back on it. */
  moment: { at: number; looked: boolean } | null;
  /** The last day (YYYY-MM-DD) they finished the ritual. */
  done: string | null;
  /** The last day (YYYY-MM-DD) one of the daily reminders was opened. */
  opened: string | null;
  /** "Would another time help?" is sent once only. */
  missedSent: boolean;
  /** The morning and evening reminders. */
  circle: SavedCircle | null;
};

/** Before this hour it is still "tonight": tomorrow morning means the morning that is coming. */
const NIGHT_ENDS = 5;

/** The same date `months` later, or the last day of a shorter month. */
function monthsAfter(day: Date, months: number): Date {
  const last = new Date(day.getFullYear(), day.getMonth() + months + 1, 0).getDate();
  return new Date(day.getFullYear(), day.getMonth() + months, Math.min(day.getDate(), last));
}

/** Turns the choices into what to keep, or `null` when they chose no reminders at all. */
export function saveReminders(
  reminders: RitualReminders,
  choice: RitualReminderChoice,
  now: Date,
  previous: SavedReminders | null,
): SavedReminders | null {
  const dailyOption = reminders.daily.options.find((o) => o.id === choice.daily);
  let daily: SavedReminders['daily'] = null;
  if (dailyOption && dailyOption.times.length > 0) {
    // Two boxes with the same time are one reminder.
    const times = [...new Set(dailyOption.times.map((t, i) => choice.times[i] ?? t.at))].sort();
    // The first day is the first one that still has a reminder to come.
    let first = 0;
    // Weekly and monthly ones start next week or month: they have just done it today.
    while (
      dailyOption.every === 'day' &&
      (times.every((t) => at(now, first, t) <= now) ||
        (dailyOption.weekdaysOnly && isWeekend(at(now, first, times[0]!))))
    ) {
      first++;
    }
    if (dailyOption.weekday !== null) {
      // The next such day after today is the first, so it counts from a week before that.
      const day = choice.weekday ?? dailyOption.weekday;
      first = ((day - now.getDay() + 6) % 7) + 1 - 7;
    }
    let from = localDay(at(now, first, times[0]!));
    // The first of this month counts as the first one, so the next is the first of next month.
    if (dailyOption.firstOfMonth) from = `${from.slice(0, 7)}-01`;
    if (dailyOption.every === 'date') {
      if (!choice.dailyDay) return null;
      from = choice.dailyDay;
    }
    daily = { option: dailyOption.id, times, from };
  }

  const option = reminders.lookBack.options.find((o) => o.id === choice.lookBack);
  let lookBack: SavedReminders['lookBack'] = null;
  const moment =
    asksForMoment(reminders, choice) && choice.momentDay && choice.momentAt
      ? { at: at(dayFrom(choice.momentDay), 0, choice.momentAt).getTime(), looked: false }
      : null;
  if (option?.minutes) {
    const before = previous?.lookBack;
    // Saving again must not move one that counts from when they first saved it.
    const stands =
      !moment && !previous?.moment && before?.option === option.id && before.at > now.getTime();
    lookBack = {
      option: option.id,
      shown: option.id,
      at: stands ? before.at : minutesFrom(moment?.at ?? now.getTime(), option.minutes).getTime(),
    };
  } else if (option?.time) {
    const time = choice.lookBackAt ?? option.time.at;
    let shown = option;
    // "This evening" is the evening of the day they are getting ready for.
    const day = moment ? new Date(moment.at) : now;
    let when = at(day, 0, time);
    if (option.day === 'chosen') {
      if (!choice.lookBackDay) return null;
      when = at(dayFrom(choice.lookBackDay), 0, time);
    } else if (option.day === 'tomorrow') {
      const tonight = reminders.lookBack.opens === 'look-back' && now.getHours() < NIGHT_ENDS;
      if (!(tonight && when > now)) when = at(now, 1, time);
    } else if (option.inDays) {
      when = at(now, option.inDays, time);
    } else if (when.getTime() <= Math.max(now.getTime(), moment?.at ?? 0)) {
      const next = reminders.lookBack.options.find((o) => o.id === option.ifPassed);
      if (next?.time) shown = next;
      when = at(day, 1, next?.time?.at ?? time);
    }
    lookBack = { option: option.id, shown: shown.id, at: when.getTime() };
  }
  if (!daily && !lookBack && !moment) return null;
  return {
    daily,
    lookBack,
    moment,
    done: previous?.done ?? null,
    opened: null,
    missedSent: previous ? missedWasSent(reminders, previous, now) : false,
    circle: null,
  };
}

/** The day chosen had already gone, so it will come the next day: the screen tells them. */
export const lookBackMoved = (
  reminders: RitualReminders,
  saved: SavedReminders,
  now: Date,
): boolean =>
  !!saved.lookBack &&
  !(saved.moment && saved.moment.at > now.getTime()) &&
  reminders.lookBack.options.find((o) => o.id === saved.lookBack!.option)?.day === 'today' &&
  localDay(new Date(saved.lookBack.at)) !== localDay(now);

/* -------------------------------------------------------------- what is waiting */

export type PlannedReminder = {
  /** Unique within the ritual. */
  id: string;
  title: string;
  body: string;
  opens: 'start' | 'begin' | 'quick' | 'look-back' | 'reminders';
  trigger:
    | { type: 'date'; at: Date }
    | { type: 'daily'; hour: number; minute: number }
    /** 1 is Sunday, as phones count. */
    | { type: 'weekly'; weekday: number; hour: number; minute: number };
};

/** The days that have a daily reminder, from the first, up to `limit` of them. */
function reminderDays(
  reminders: RitualReminders,
  daily: NonNullable<SavedReminders['daily']>,
  limit: number,
): Date[] {
  const option = reminders.daily.options.find((o) => o.id === daily.option);
  const weekdaysOnly = option?.weekdaysOnly ?? false;
  const from = dayFrom(daily.from);
  if (option?.every === 'date') return [from];
  // `from` is the day they saved it, or a week before the first of the days they chose.
  if (option?.every === 'week' || option?.every === 'month') {
    return Array.from({ length: limit }, (_, i) =>
      option.every === 'week' ? at(from, 7 * (i + 1), '00:00') : monthsAfter(from, i + 1),
    );
  }
  const days: Date[] = [];
  const max = reminders.daily.forDays;
  for (let i = 0; days.length < limit && (max === null || i < max); i++) {
    const day = at(from, i, '00:00');
    if (!(weekdaysOnly && isWeekend(day))) days.push(day);
  }
  return days;
}

/** When "Would another time help?" is due if nothing is opened: the day after three missed in a row. */
function missedAt(reminders: RitualReminders, saved: SavedReminders): Date | null {
  if (!saved.daily) return null;
  // Far enough ahead to pass the last opened day, whenever that was.
  const elapsed = saved.opened
    ? Math.round((dayFrom(saved.opened).getTime() - dayFrom(saved.daily.from).getTime()) / 864e5)
    : 0;
  const days = reminderDays(reminders, saved.daily, Math.max(0, elapsed) + 5);
  const missed = saved.opened ? days.filter((d) => localDay(d) > saved.opened!) : days;
  return missed[3] ? at(missed[3], 0, saved.daily.times[0]!) : null;
}

const missedWasSent = (reminders: RitualReminders, saved: SavedReminders, now: Date): boolean => {
  if (saved.missedSent) return true;
  const due = missedAt(reminders, saved);
  return due !== null && due <= now;
};

/** "Would another time help?" may still come. Never for one that is sent once. */
export const canMiss = (reminders: RitualReminders, saved: SavedReminders): boolean =>
  !!saved.daily && !saved.missedSent && missedAt(reminders, saved) !== null;

/** They opened a daily reminder that was sent on this day. */
export function reminderOpened(
  reminders: RitualReminders,
  saved: SavedReminders,
  day: string,
  now: Date,
): SavedReminders {
  if (saved.opened && saved.opened >= day) return saved;
  return { ...saved, missedSent: missedWasSent(reminders, saved, now), opened: day };
}

/** They finished the look-back, so its reminder is no longer needed. */
export const lookBackDone = (saved: SavedReminders, now: Date): SavedReminders => ({
  ...saved,
  // Looking back before the moment has come is about another time: those reminders still stand.
  lookBack: saved.moment && saved.moment.at > now.getTime() ? saved.lookBack : null,
  moment:
    saved.moment && saved.moment.at <= now.getTime()
      ? { ...saved.moment, looked: true }
      : saved.moment,
  circle: saved.circle && { ...saved.circle, evened: localDay(now) },
});

/** They finished the ritual today. */
export const ritualDone = (saved: SavedReminders, now: Date): SavedReminders => ({
  ...saved,
  done: localDay(now),
});

const minutesFrom = (when: number, minutes: number) => new Date(when + minutes * 60_000);

/** The moment is too close for the reminder before it, so the screen offers what it would have opened. */
export const offersItNow = (
  reminders: RitualReminders,
  saved: SavedReminders,
  now: Date,
): 'start' | 'begin' | 'quick' | null => {
  const before = reminders.moment?.before;
  if (!before || !saved.moment || saved.moment.at <= now.getTime()) return null;
  return minutesFrom(saved.moment.at, -before.minutes) <= now ? before.opens : null;
};

/** The reminders before and after their moment that are still to come. */
export function momentReminders(
  reminders: RitualReminders,
  saved: SavedReminders,
  now: Date,
): { id: 'before' | 'after'; words: Words; at: Date; opens: PlannedReminder['opens'] }[] {
  const { moment } = reminders;
  if (!moment || !saved.moment) return [];
  const { before, after } = moment;
  const found: ReturnType<typeof momentReminders> = [
    {
      id: 'before',
      words: before,
      at: minutesFrom(saved.moment.at, -before.minutes),
      opens: before.opens,
    },
  ];
  if (after && !saved.moment.looked) {
    const when = minutesFrom(saved.moment.at, after.minutes);
    found.push({ id: 'after', words: after, at: when, opens: 'look-back' });
  }
  return found.filter((r) => r.at > now);
}

/** Weekly and monthly ones are put on the phone one by one, this many ahead, whenever the app opens. */
const AHEAD = { day: 0, week: 26, month: 12, date: 1 };

/** Everything the phone should have waiting for this ritual now. */
export function plannedReminders(
  reminders: RitualReminders,
  saved: SavedReminders,
  now: Date,
): PlannedReminder[] {
  if (reminders.circle && saved.circle) {
    return plannedCircle(reminders.circle, reminders.missed, saved.circle, saved.done, now);
  }
  const planned: PlannedReminder[] = [];
  const option = reminders.daily.options.find((o) => o.id === saved.daily?.option);
  if (saved.daily && option) {
    const { title, body, opens, forDays } = reminders.daily;
    if (forDays !== null || option.every !== 'day') {
      const elapsed = Math.max(
        0,
        Math.floor((now.getTime() - dayFrom(saved.daily.from).getTime()) / 864e5),
      );
      const gone =
        option.every === 'week' || option.every === 'month'
          ? Math.floor(elapsed / (option.every === 'week' ? 7 : 28))
          : 0;
      for (const day of reminderDays(
        reminders,
        saved.daily,
        forDays ?? gone + AHEAD[option.every],
      )) {
        if (reminders.daily.skipIfDone && saved.done === localDay(day)) continue;
        for (const time of saved.daily.times) {
          const when = at(day, 0, time);
          if (when <= now) continue;
          const id = `daily-${localDay(day)}-${time}`;
          planned.push({ id, title, body, opens, trigger: { type: 'date', at: when } });
        }
      }
    } else {
      for (const time of saved.daily.times) {
        const [hour, minute] = time.split(':').map(Number) as [number, number];
        if (option.weekdaysOnly) {
          for (let weekday = 2; weekday <= 6; weekday++) {
            const id = `daily-${weekday}-${time}`;
            planned.push({
              id,
              title,
              body,
              opens,
              trigger: { type: 'weekly', weekday, hour, minute },
            });
          }
        } else {
          planned.push({
            id: `daily-${time}`,
            title,
            body,
            opens,
            trigger: { type: 'daily', hour, minute },
          });
        }
      }
    }
    const due = missedWasSent(reminders, saved, now) ? null : missedAt(reminders, saved);
    if (due) {
      const { title: t, body: b } = reminders.missed;
      // Weekly or monthly, it takes the place of the one due at that moment: never two at once.
      const same =
        option.every === 'day'
          ? -1
          : planned.findIndex(
              (p) => p.trigger.type === 'date' && p.trigger.at.getTime() === due.getTime(),
            );
      if (same >= 0) planned.splice(same, 1);
      planned.push({
        id: 'missed',
        title: t,
        body: b,
        opens: 'reminders',
        trigger: { type: 'date', at: due },
      });
    }
  }
  for (const { id, words, at: when, opens } of momentReminders(reminders, saved, now)) {
    const { title, body } = words;
    planned.push({ id, title, body, opens, trigger: { type: 'date', at: when } });
  }
  const shown = reminders.lookBack.options.find((o) => o.id === saved.lookBack?.shown);
  if (saved.lookBack && shown?.title && shown.body && saved.lookBack.at > now.getTime()) {
    planned.push({
      id: 'look-back',
      title: shown.title,
      body: shown.body,
      opens: reminders.lookBack.opens,
      trigger: { type: 'date', at: new Date(saved.lookBack.at) },
    });
  }
  return planned;
}

/**
 * A phone keeps only so many reminders waiting. The ones that repeat by themselves always stay; of the
 * rest, the soonest. Whatever is left out is put back as earlier ones are sent, when the app opens.
 */
export function withinLimit<T extends PlannedReminder>(planned: T[], limit: number): T[] {
  const when = (p: T) => (p.trigger.type === 'date' ? p.trigger.at.getTime() : 0);
  return [...planned].sort((a, b) => when(a) - when(b)).slice(0, limit);
}

/** Saves the morning and evening reminders. `done`: the last day they did the morning. */
export const saveCircleReminders = (
  circle: RitualCircle,
  choice: CircleChoice,
  now: Date,
  done: string | null,
  previous: SavedReminders | null,
): SavedReminders => ({
  daily: null,
  lookBack: null,
  moment: null,
  done,
  opened: null,
  missedSent: false,
  circle: saveCircle(circle, choice, now, done, previous?.circle ?? null),
});

/** Whether anything is still to come, so "My reminders" shows the choices as they are. */
export function choiceFromSaved(
  reminders: RitualReminders,
  saved: SavedReminders | null,
  now: Date,
): RitualReminderChoice {
  // The time that is always there is chosen already.
  const choice = reminders.daily.fixed
    ? chooseDaily(reminders, emptyReminderChoice(), reminders.daily.options[0]!.id)
    : emptyReminderChoice();
  if (!saved) return choice;
  if (saved.moment && saved.moment.at > now.getTime()) {
    const when = new Date(saved.moment.at);
    choice.moment = reminders.moment?.options.find((o) => o.asks)?.id ?? null;
    choice.momentDay = localDay(when);
    choice.momentAt = `${pad(when.getHours())}:${pad(when.getMinutes())}`;
  }
  const planned = plannedReminders(reminders, saved, now);
  if (saved.daily && planned.some((p) => p.id.startsWith('daily-'))) {
    choice.daily = saved.daily.option;
    choice.times = [...saved.daily.times];
    const option = reminders.daily.options.find((o) => o.id === saved.daily!.option);
    if (option && option.weekday !== null) choice.weekday = dayFrom(saved.daily.from).getDay();
    if (isOnDate(option)) choice.dailyDay = saved.daily.from;
  }
  if (planned.some((p) => p.id === 'look-back')) {
    const when = new Date(saved.lookBack!.at);
    const hidden = reminders.lookBack.options.find((o) => o.id === saved.lookBack!.shown)?.hidden;
    choice.lookBack = hidden ? saved.lookBack!.option : saved.lookBack!.shown;
    choice.lookBackAt = `${pad(when.getHours())}:${pad(when.getMinutes())}`;
    // "Tomorrow", looked at again on the day itself, is that date: saving again must not move it.
    const { options } = reminders.lookBack;
    const chosen = options.find((o) => o.day === 'chosen');
    const shown = options.find((o) => o.id === choice.lookBack);
    if (shown?.day === 'chosen' || (chosen && localDay(when) !== localDay(at(now, 1, '00:00')))) {
      choice.lookBack = chosen?.id ?? choice.lookBack;
      choice.lookBackDay = localDay(when);
    }
  }
  return choice;
}

/** Saved choices read back from the phone, or `null` when they no longer fit the ritual. */
export function parseSavedReminders(
  raw: unknown,
  reminders: RitualReminders,
): SavedReminders | null {
  const r = record(raw);
  if (!r) return null;
  const d = record(r.daily);
  const l = record(r.lookBack);
  const daily =
    d &&
    reminders.daily.options.some((o) => o.id === d.option && o.times.length > 0) &&
    Array.isArray(d.times) &&
    d.times.length > 0 &&
    d.times.every(isReminderTime) &&
    isDay(d.from)
      ? { option: d.option as string, times: d.times as string[], from: d.from }
      : null;
  const has = (id: unknown) =>
    reminders.lookBack.options.some((o) => o.id === id && (o.time || o.minutes));
  const lookBack =
    l && has(l.option) && has(l.shown) && typeof l.at === 'number'
      ? { option: l.option as string, shown: l.shown as string, at: l.at }
      : null;
  const m = record(r.moment);
  const moment =
    reminders.moment && m && typeof m.at === 'number'
      ? { at: m.at, looked: m.looked === true }
      : null;
  const circle = parseSavedCircle(r.circle, reminders.circle);
  if (!daily && !lookBack && !moment && !circle) return null;
  return {
    daily,
    lookBack,
    moment,
    circle,
    done: isDay(r.done) ? r.done : null,
    opened: isDay(r.opened) ? r.opened : null,
    missedSent: r.missedSent === true,
  };
}
