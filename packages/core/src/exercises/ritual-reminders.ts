/**
 * A ritual's reminders: the choices on "Your reminders", and exactly which notifications they turn
 * into. Pure, so the rules in Caroline's document can be tested without a phone. The app asks
 * `plannedReminders` what should be waiting and gives that to the phone; nothing is sent from a server.
 *
 * The words never name the ritual or say what it is for. All times are the phone's local time.
 */

export type RitualReminderTime = { label: string; at: string };

export type RitualDailyOption = {
  id: string;
  label: string;
  message: string | null;
  /** None: "No thank you". */
  times: RitualReminderTime[];
  weekdaysOnly: boolean;
  /** How often: every day, or the day of the week or month they saved it on. */
  every: 'day' | 'week' | 'month';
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
  heading: string | null;
  title: string | null;
  body: string | null;
};

type Words = { heading: string; title: string; body: string };

export type RitualReminders = {
  daily: Words & {
    text: string;
    start: string;
    opens: 'start' | 'quick';
    /** Stops after this many days; `null` carries on until they stop it. */
    forDays: number | null;
    options: RitualDailyOption[];
  };
  /** The reminder that is sent once. It opens the look-back, or the short version of the ritual. */
  lookBack: {
    text: string;
    start: string;
    opens: 'look-back' | 'quick';
    options: RitualLookBackOption[];
  };
  missed: Words;
};

/* ------------------------------------------------------------------ parsing */

type Raw = Record<string, unknown>;
const record = (v: unknown): Raw | null =>
  v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : null;
const str = (v: unknown, max = 300): string | null => {
  if (typeof v !== 'string') return null;
  const t = v.trim();
  return t.length > 0 && t.length <= max ? t : null;
};
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
export const isReminderTime = (v: unknown): v is string => typeof v === 'string' && TIME.test(v);

const isWeekday = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 6;

function parseTime(v: unknown): RitualReminderTime | null {
  const t = record(v);
  const label = str(t?.label, 40);
  return t && label && isReminderTime(t.at) ? { label, at: t.at } : null;
}

function parseWords(v: Raw): Words | null {
  const heading = str(v.heading, 80);
  const title = str(v.title, 80);
  const body = str(v.body, 160);
  return heading && title && body ? { heading, title, body } : null;
}

export function parseRitualReminders(raw: unknown): RitualReminders | null {
  const r = record(raw);
  const d = record(r?.daily);
  const l = record(r?.lookBack);
  const m = record(r?.missed);
  if (!d || !l || !m) return null;
  const dailyWords = parseWords(d);
  const missed = parseWords(m);
  const dailyText = str(d.text, 80);
  const dailyStart = str(d.start);
  const lookText = str(l.text, 80);
  const lookStart = str(l.start);
  if (!dailyWords || !missed || !dailyText || !dailyStart || !lookText || !lookStart) return null;
  if (!Array.isArray(d.options) || !Array.isArray(l.options)) return null;

  const dailyOptions: RitualDailyOption[] = [];
  for (const v of d.options) {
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
      every: o.every === 'week' || o.every === 'month' ? o.every : 'day',
      weekday: o.every === 'week' && isWeekday(o.weekday) ? o.weekday : null,
    });
  }

  const lookOptions: RitualLookBackOption[] = [];
  for (const v of l.options) {
    const o = record(v);
    const id = str(o?.id, 40);
    const label = str(o?.label, 80);
    if (!o || !id || !label) return null;
    const time = o.at ? parseTime({ label: o.timeLabel, at: o.at }) : null;
    const words = time ? parseWords(o) : null;
    if (o.at && (!time || !words)) return null;
    const inDays = typeof o.inDays === 'number' && o.inDays >= 1 ? Math.floor(o.inDays) : null;
    lookOptions.push({
      id,
      label,
      message: str(o.message),
      time,
      day: inDays ? 'later' : o.day === 'tomorrow' || o.day === 'chosen' ? o.day : 'today',
      inDays,
      ifPassed: str(o.ifPassed, 40),
      heading: words?.heading ?? null,
      title: words?.title ?? null,
      body: words?.body ?? null,
    });
  }
  if (lookOptions.some((o) => o.ifPassed && !lookOptions.find((x) => x.id === o.ifPassed)?.time)) {
    return null;
  }
  const forDays = typeof d.forDays === 'number' && d.forDays > 0 ? Math.floor(d.forDays) : null;
  return {
    daily: {
      ...dailyWords,
      text: dailyText,
      start: dailyStart,
      opens: d.opens === 'quick' ? 'quick' : 'start',
      forDays,
      options: dailyOptions,
    },
    lookBack: {
      text: lookText,
      start: lookStart,
      opens: l.opens === 'quick' ? 'quick' : 'look-back',
      options: lookOptions,
    },
    missed,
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
  lookBack: string | null;
  lookBackAt: string | null;
  /** The date they picked (YYYY-MM-DD), for a day of their own choosing. */
  lookBackDay: string | null;
};

export const emptyReminderChoice = (): RitualReminderChoice => ({
  daily: null,
  times: [],
  weekday: null,
  lookBack: null,
  lookBackAt: null,
  lookBackDay: null,
});

export function chooseDaily(
  reminders: RitualReminders,
  choice: RitualReminderChoice,
  id: string,
): RitualReminderChoice {
  const option = reminders.daily.options.find((o) => o.id === id);
  if (!option || choice.daily === id) return choice;
  const { times, weekday } = option;
  return { ...choice, daily: id, times: times.map((t) => t.at), weekday };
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

/** What has to be put right before saving: no date picked yet, or a time that has gone. */
export function reminderProblem(
  reminders: RitualReminders,
  choice: RitualReminderChoice,
  now: Date,
): 'pickDate' | 'pickLater' | null {
  const option = reminders.lookBack.options.find((o) => o.id === choice.lookBack);
  if (option?.day !== 'chosen' || !option.time) return null;
  if (!choice.lookBackDay) return 'pickDate';
  const when = at(dayFrom(choice.lookBackDay), 0, choice.lookBackAt ?? option.time.at);
  return when > now ? null : 'pickLater';
}

/** What is kept on the phone once they tap "Save my reminders". No words of theirs are in it. */
export type SavedReminders = {
  daily: { option: string; times: string[]; from: string } | null;
  /** `shown` is the option whose words are used: the morning's when this evening had already passed. */
  lookBack: { option: string; shown: string; at: number } | null;
  /** The last day (YYYY-MM-DD) one of the daily reminders was opened. */
  opened: string | null;
  /** "Would another time help?" is sent once only. */
  missedSent: boolean;
};

const pad = (n: number) => String(n).padStart(2, '0');
export const localDay = (d: Date): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** That local time on the day `days` after `day`. Built from parts, so clock changes are handled. */
function at(day: Date, days: number, time: string): Date {
  const [h, m] = time.split(':').map(Number) as [number, number];
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() + days, h, m, 0, 0);
}
const dayFrom = (day: string): Date => {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d);
};
/** Before this hour it is still "tonight": tomorrow morning means the morning that is coming. */
const NIGHT_ENDS = 5;

const isWeekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;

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
    daily = { option: dailyOption.id, times, from: localDay(at(now, first, times[0]!)) };
  }

  const option = reminders.lookBack.options.find((o) => o.id === choice.lookBack);
  let lookBack: SavedReminders['lookBack'] = null;
  if (option?.time) {
    const time = choice.lookBackAt ?? option.time.at;
    let shown = option;
    let when = at(now, 0, time);
    if (option.day === 'chosen') {
      if (!choice.lookBackDay) return null;
      when = at(dayFrom(choice.lookBackDay), 0, time);
    } else if (option.day === 'tomorrow') {
      const tonight = reminders.lookBack.opens === 'look-back' && now.getHours() < NIGHT_ENDS;
      if (!(tonight && when > now)) when = at(now, 1, time);
    } else if (option.inDays) {
      when = at(now, option.inDays, time);
    } else if (when <= now) {
      const next = reminders.lookBack.options.find((o) => o.id === option.ifPassed);
      if (next?.time) shown = next;
      when = at(now, 1, next?.time?.at ?? time);
    }
    lookBack = { option: option.id, shown: shown.id, at: when.getTime() };
  }
  if (!daily && !lookBack) return null;
  return {
    daily,
    lookBack,
    opened: null,
    missedSent: previous ? missedWasSent(reminders, previous, now) : false,
  };
}

/** The day chosen had already gone, so it will come the next day: the screen tells them. */
export const lookBackMoved = (
  reminders: RitualReminders,
  saved: SavedReminders,
  now: Date,
): boolean =>
  !!saved.lookBack &&
  reminders.lookBack.options.find((o) => o.id === saved.lookBack!.option)?.day === 'today' &&
  localDay(new Date(saved.lookBack.at)) !== localDay(now);

/* -------------------------------------------------------------- what is waiting */

export type PlannedReminder = {
  /** Unique within the ritual. */
  id: string;
  title: string;
  body: string;
  opens: 'start' | 'quick' | 'look-back' | 'reminders';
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
export const lookBackDone = (saved: SavedReminders): SavedReminders => ({
  ...saved,
  lookBack: null,
});

/** Weekly and monthly ones are put on the phone one by one, this many ahead, whenever the app opens. */
const AHEAD = { day: 0, week: 26, month: 12 };

/** Everything the phone should have waiting for this ritual now. */
export function plannedReminders(
  reminders: RitualReminders,
  saved: SavedReminders,
  now: Date,
): PlannedReminder[] {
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
        option.every === 'day' ? 0 : Math.floor(elapsed / (option.every === 'week' ? 7 : 28));
      for (const day of reminderDays(
        reminders,
        saved.daily,
        forDays ?? gone + AHEAD[option.every],
      )) {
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

/** Whether anything is still to come, so "My reminders" shows the choices as they are. */
export function choiceFromSaved(
  reminders: RitualReminders,
  saved: SavedReminders | null,
  now: Date,
): RitualReminderChoice {
  const choice = emptyReminderChoice();
  if (!saved) return choice;
  const planned = plannedReminders(reminders, saved, now);
  if (saved.daily && planned.some((p) => p.id.startsWith('daily-'))) {
    choice.daily = saved.daily.option;
    choice.times = [...saved.daily.times];
    const option = reminders.daily.options.find((o) => o.id === saved.daily!.option);
    if (option && option.weekday !== null) choice.weekday = dayFrom(saved.daily.from).getDay();
  }
  if (planned.some((p) => p.id === 'look-back')) {
    const when = new Date(saved.lookBack!.at);
    choice.lookBack = saved.lookBack!.shown;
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
  const DAY = /^\d{4}-\d{2}-\d{2}$/;
  const d = record(r.daily);
  const l = record(r.lookBack);
  const daily =
    d &&
    reminders.daily.options.some((o) => o.id === d.option && o.times.length > 0) &&
    Array.isArray(d.times) &&
    d.times.length > 0 &&
    d.times.every(isReminderTime) &&
    typeof d.from === 'string' &&
    DAY.test(d.from)
      ? { option: d.option as string, times: d.times as string[], from: d.from }
      : null;
  const has = (id: unknown) => reminders.lookBack.options.some((o) => o.id === id && o.time);
  const lookBack =
    l && has(l.option) && has(l.shown) && typeof l.at === 'number'
      ? { option: l.option as string, shown: l.shown as string, at: l.at }
      : null;
  if (!daily && !lookBack) return null;
  return {
    daily,
    lookBack,
    opened: typeof r.opened === 'string' && DAY.test(r.opened) ? r.opened : null,
    missedSent: r.missedSent === true,
  };
}
