import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseGuidedExercise } from './exercise';
import {
  backFrom,
  canFinishLookBack,
  chooseOption,
  isShown,
  keepFromScreen,
  linkedRituals,
  moveTo,
  newVisit,
  pauseVisit,
  ritualButtons,
  parseRitualKept,
  placeAfter,
  placeAfterBegin,
  placeToOpen,
  quoteLines,
  ritualScreen,
  ritualSteps,
  ritualStartingAnswers,
  switchToggle,
  withLiveLinks,
  writtenAnswers,
  emptyRitualKept,
  type Ritual,
  type RitualAnswers,
} from './ritual';
import {
  chooseDaily,
  chooseLookBack,
  choiceFromSaved,
  emptyReminderChoice,
  lookBackDone,
  lookBackMoved,
  parseSavedReminders,
  plannedReminders,
  reminderOpened,
  saveReminders,
  type RitualReminderChoice,
} from './ritual-reminders';

const manifest = JSON.parse(
  readFileSync(new URL('../../../../content/exercises/rituals-v1.json', import.meta.url), 'utf8'),
) as { exercises: { slug: string }[]; practices: { slug: string; freeAccess?: boolean }[] };
const raw = (slug: string) => manifest.exercises.find((e) => e.slug === slug)!;
const load = (slug: string): Ritual => parseGuidedExercise(raw(slug))!.ritual!;
const sigh = load('sigh-of-sovereignty');
const peace = load('teaching-the-body-that-peace-is-safe');
const morning = load('morning-ritual');
const powerdown = load('the-powerdown-ritual');
const shown = (r: Ritual, id: string, answers: RitualAnswers = {}) =>
  r.screens.find((s) => s.id === id)!.blocks.filter((b) => isShown(b.when, answers));
const quotes = (r: Ritual, id: string, answers: RitualAnswers = {}) =>
  shown(r, id, answers).flatMap((b) => (b.type === 'quote' ? quoteLines(r, b.lines, answers) : []));

describe('the four rituals', () => {
  it('all open, with a simple version for apps installed before rituals existed', () => {
    for (const e of manifest.exercises) {
      const exercise = parseGuidedExercise(e)!;
      expect(exercise.kind).toBe('ritual');
      expect(exercise.steps.length).toBe(ritualSteps(exercise.ritual!).length);
      expect(JSON.stringify(exercise.steps)).not.toMatch(/\{part\}|\*\*/);
    }
  });

  it('are members only, apart from Sigh of Sovereignty', () => {
    expect(manifest.practices.filter((p) => p.freeAccess).map((p) => p.slug)).toEqual([
      'sigh-of-sovereignty',
    ]);
  });

  it('are not opened with anything missing', () => {
    const broken = structuredClone(raw('morning-ritual')) as unknown as {
      ritual: { screens: { role: string; blocks: { text?: string; id?: string }[] }[] };
    };
    broken.ritual.screens = broken.ritual.screens.filter((s) => s.role !== 'pause');
    expect(parseGuidedExercise(broken)).toBeNull();
    const renamed = structuredClone(raw('sigh-of-sovereignty')) as unknown as typeof broken;
    renamed.ritual.screens.flatMap((s) => s.blocks).find((b) => b.id === 'fit')!.id = 'other';
    expect(parseGuidedExercise(renamed)).toBeNull();
  });
});

describe('moving through a ritual', () => {
  it('shows "Why this helps" after Begin the first time only', () => {
    expect(placeAfterBegin(sigh, { seenWhy: false, seenFirst: false })).toBe('why');
    expect(placeAfterBegin(sigh, { seenWhy: true, seenFirst: false })).toBe('arrive');
  });

  it('goes through every screen in order and ends at the first screen', () => {
    const steps = ritualSteps(morning);
    expect(steps.map((s) => s.step)).toEqual([1, 2, 3, 4, 4, 4, 4, 5, 6]);
    expect(steps.map((s) => placeAfter(morning, s)).at(-1)).toBe('finish');
    expect(placeAfter(morning, ritualScreen(morning, 'finish'))).toBe('reminders');
    expect(placeAfter(morning, ritualScreen(morning, 'look-back'))).toBe('later-end');
    expect(placeAfter(morning, ritualScreen(morning, 'look-back-end'))).toBe('start');
    expect(placeAfter(morning, ritualScreen(morning, 'quick'))).toBe('start');
  });

  it('opens straight from a reminder where the document says', () => {
    expect(placeToOpen(sigh, 'quick')).toBe('silent-sigh');
    expect(placeToOpen(sigh, 'look-back')).toBe('later');
    expect(placeToOpen(sigh, 'reminders')).toBe('reminders');
    expect(placeToOpen(sigh, 'anything else')).toBe('start');
  });

  it('has the buttons on the screens, without reminders on the website', () => {
    const labels = (r: Ritual, id: string, answers: RitualAnswers = {}, canRemind = true) => {
      const b = ritualButtons(
        r,
        r.screens.find((s) => s.id === id)!,
        answers,
        canRemind,
      );
      return [b.main?.label, b.second?.label, b.canStop];
    };
    expect(labels(sigh, 'arrive')).toEqual(['Next', undefined, false]);
    expect(labels(sigh, 'claim')).toEqual(['Finish', undefined, false]);
    expect(labels(peace, 'let-go')).toEqual(['Next', 'Once was enough today', false]);
    expect(labels(powerdown, 'light')).toEqual(['It’s off', undefined, false]);
    expect(labels(powerdown, 'finish')).toEqual(['Set my reminders', 'Goodnight', false]);
    expect(labels(powerdown, 'finish', {}, false)).toEqual(['Goodnight', undefined, false]);
    expect(labels(sigh, 'silent-sigh')).toEqual(['Done', 'I have 90 seconds', true]);
    expect(labels(sigh, 'later')).toEqual([undefined, 'Not now', false]);
    expect(labels(sigh, 'later', { how: 'none' })).toEqual(['Finish', 'Not now', false]);
    expect(labels(sigh, 'pause')).toEqual(['Carry on', 'Finish for now', false]);
  });

  it('Carry on returns to the same screen with everything still filled in', () => {
    let visit = moveTo(sigh, newVisit(sigh, emptyRitualKept()), 'second-sigh');
    visit = { ...visit, answers: { sound: 'tired', need: 'old' } };
    const paused = pauseVisit(sigh, visit);
    expect(paused).toMatchObject({ paused: true, answers: { sound: 'tired' } });
    expect(paused.answers.need).toBeUndefined();
    expect(backFrom(sigh, paused)).toMatchObject({ place: 'second-sigh', paused: false });
    expect(backFrom(sigh, backFrom(sigh, visit)!)).toBeNull();
    // From a reminder, Back goes to the first screen.
    expect(backFrom(sigh, newVisit(sigh, emptyRitualKept(), 'silent-sigh'))!.place).toBe('start');
  });

  it('gets darker through The PowerDown Ritual only', () => {
    expect(ritualSteps(powerdown).map((s) => s.shade)).toEqual([0, 1, 1, 2, 3, 4]);
    expect(ritualScreen(powerdown, 'quick').shade).toBe(3);
    expect(ritualScreen(powerdown, 'pause').shade).toBe(0);
    expect(morning.screens.every((s) => s.shade === 0)).toBe(true);
  });
});

describe('choices that change the words', () => {
  it('Too big today swaps the gold words, and These words fit brings them back', () => {
    const first = ['“I am safe in this breath.”', '“I belong in this moment.”'];
    expect(quotes(sigh, 'claim')).toEqual(first);
    expect(quotes(sigh, 'claim', { fit: 'too-big-today' })).toEqual(['“This breath is mine.”']);
    expect(quotes(sigh, 'claim', { fit: 'these-words-fit' })).toEqual(first);
  });

  it('toggles bring the first words back when tapped again', () => {
    const on = switchToggle({}, 'not-today');
    expect(quotes(peace, 'invite', on)[0]).toBe('“I made room for it.');
    expect(quotes(peace, 'invite', switchToggle(on, 'not-today'))[0]).toBe('“Peace is possible.');
    expect(quotes(powerdown, 'enough', { 'wont-go-in': 'on' })).toEqual([
      '“I’m willing to stop for today.”',
    ]);
  });

  it('greets the part they tapped, and hides the numb words for a new part', () => {
    const temple = morning.screens.find((s) => s.id === 'temple')!;
    expect(quotes(morning, 'temple')).toEqual(['“I greet you, body. Thank you for holding me.”']);
    const numb = switchToggle(chooseOption(morning, temple, {}, 'part', 'shoulders'), 'numb');
    expect(quotes(morning, 'temple', numb)[0]).toContain('shoulders');
    expect(numb.numb).toBe('on');
    expect(chooseOption(morning, temple, numb, 'part', 'feet')).toEqual({ part: 'feet' });
  });

  it('carries only what they wrote, and only for the way it went', () => {
    const back = (...ids: string[]) =>
      ids.map((x) => ({ label: null, from: [x], otherwise: null, quote: false }));
    const answers = { how: 'sighed', about: ' ', noticed: 'my jaw let go', stop: 'being polite' };
    expect(writtenAnswers(sigh, back('about', 'noticed', 'stop'), answers)).toEqual([
      {
        id: 'noticed',
        label: 'When I let it out, I noticed',
        value: 'my jaw let go',
        quote: false,
      },
      {
        id: 'stop',
        label: 'Something I’d like to stop holding in',
        value: 'being polite',
        quote: false,
      },
    ]);
    expect(writtenAnswers(sigh, back('noticed'), { ...answers, how: 'none' })).toEqual([]);
  });

  it('offers Finish on the look-back only after they choose', () => {
    const later = ritualScreen(sigh, 'look-back');
    expect(canFinishLookBack(later, {})).toBe(false);
    expect(canFinishLookBack(later, { how: 'none' })).toBe(true);
  });
});

describe('links to another ritual', () => {
  it('leaves the whole sentence out until that ritual is live', () => {
    expect(linkedRituals(morning)).toEqual(['the-powerdown-ritual']);
    const end = (r: Ritual) =>
      ritualScreen(r, 'look-back-end').blocks.some((b) => b.type === 'link');
    expect(end(withLiveLinks(morning, []))).toBe(false);
    expect(end(withLiveLinks(morning, ['the-powerdown-ritual']))).toBe(true);
  });
});

describe('what stays on the device', () => {
  const now = Date.UTC(2027, 0, 1, 21);
  const unfinished = powerdown.screens.find((s) => s.id === 'unfinished')!;
  const later = ritualScreen(powerdown, 'look-back');

  it('fills in "Last night, I put down…" the next morning, and forgets it after two days', () => {
    const kept = keepFromScreen(
      powerdown,
      unfinished,
      { asking: 'the email' },
      emptyRitualKept(),
      now,
    );
    const next = (hours: number) =>
      ritualStartingAnswers(
        powerdown,
        parseRitualKept(JSON.parse(JSON.stringify(kept)), powerdown, now + hours * 36e5),
      );
    expect(next(11)).toEqual({ 'put-down': 'the email' });
    expect(next(49)).toEqual({});
  });

  it('changes or deletes it when they do', () => {
    const kept = keepFromScreen(
      powerdown,
      unfinished,
      { asking: 'the email' },
      emptyRitualKept(),
      now,
    );
    expect(
      keepFromScreen(powerdown, later, { 'put-down': 'the call' }, kept, now).written.asking!.text,
    ).toBe('the call');
    expect(keepFromScreen(powerdown, later, { 'put-down': '' }, kept, now).written).toEqual({});
  });

  it('remembers leaving out the hold, and nothing else they chose or wrote', () => {
    let kept = emptyRitualKept();
    const answers = {
      'no-hold': 'on',
      part: 'legs',
      numb: 'on',
      meet: 'asks for help',
      scent: 'rose',
    };
    for (const s of morning.screens) kept = keepFromScreen(morning, s, answers, kept, now);
    expect(kept).toEqual({
      seenWhy: false,
      seenFirst: false,
      chosen: {},
      toggles: ['no-hold'],
      written: {},
      today: null,
      slip: null,
      words: {},
      firstDay: null,
      doneOn: null,
    });
    expect(ritualStartingAnswers(morning, kept)).toEqual({ 'no-hold': 'on' });
  });
});

/* ---------------------------------------------------------------- reminders */

const choose = (r: Ritual, daily: string | null, look: string | null): RitualReminderChoice => {
  let c = emptyReminderChoice();
  if (daily) c = chooseDaily(r.reminders, c, daily);
  if (look) c = chooseLookBack(r.reminders, c, look);
  return c;
};
// Fri 1 Jan 2027, local time.
const on = (day: number, h: number, m = 0) => new Date(2027, 0, day, h, m);
const planned = (r: Ritual, daily: string | null, look: string | null, now: Date) => {
  const saved = saveReminders(r.reminders, choose(r, daily, look), now, null)!;
  return { saved, plan: plannedReminders(r.reminders, saved, now) };
};
const dates = (plan: ReturnType<typeof plannedReminders>, prefix: string) =>
  plan.flatMap((p) => (p.id.startsWith(prefix) && p.trigger.type === 'date' ? [p.trigger.at] : []));

describe('reminders', () => {
  it('sends only what they chose, and nothing for No thank you', () => {
    expect(saveReminders(sigh.reminders, choose(sigh, null, null), on(1, 9), null)).toBeNull();
    expect(
      saveReminders(sigh.reminders, choose(sigh, 'no-thank-you', 'no-thank-you'), on(1, 9), null),
    ).toBeNull();
    expect(planned(sigh, null, 'this-evening', on(1, 9)).plan.map((p) => p.id)).toEqual([
      'look-back',
    ]);
  });

  it('Sigh and Peace: once or three times a day for seven days, then stop', () => {
    const once = dates(planned(sigh, 'once-a-day', null, on(1, 9)).plan, 'daily-');
    expect(once).toHaveLength(7);
    expect(once[0]).toEqual(on(1, 11));
    expect(once[6]).toEqual(on(7, 11));
    // Saved at three in the afternoon: today still has its 17:00.
    const three = dates(planned(peace, 'three-times-a-day', null, on(1, 15)).plan, 'daily-');
    expect(three).toHaveLength(1 + 6 * 3);
    // Saved after the last time: the week starts tomorrow.
    const late = dates(planned(sigh, 'once-a-day', null, on(1, 12)).plan, 'daily-');
    expect([late[0], late.length]).toEqual([on(2, 11), 7]);
  });

  it('Morning and PowerDown: carry on until they stop them, weekdays only if asked', () => {
    expect(planned(morning, 'every-morning', null, on(1, 9)).plan[0]!.trigger).toEqual({
      type: 'daily',
      hour: 7,
      minute: 0,
    });
    const weekly = planned(powerdown, 'weekdays-only', null, on(1, 9)).plan.filter((p) =>
      p.id.startsWith('daily-'),
    );
    expect(weekly.map((p) => p.trigger.type === 'weekly' && p.trigger.weekday)).toEqual([
      2, 3, 4, 5, 6,
    ]);
  });

  it('uses the next morning, and says so, when this evening has already passed', () => {
    const { saved, plan } = planned(sigh, null, 'this-evening', on(1, 20));
    expect(dates(plan, 'look-back')).toEqual([on(2, 8, 30)]);
    expect(plan[0]!.title).toBe('A fresh look back');
    expect(lookBackMoved(sigh.reminders, saved, on(1, 20))).toBe(true);
    const m = planned(morning, null, 'this-afternoon', on(1, 16));
    expect(dates(m.plan, 'look-back')).toEqual([on(2, 15)]);
    expect(lookBackMoved(morning.reminders, m.saved, on(1, 16))).toBe(true);
  });

  it('after midnight, tomorrow morning is the morning that is coming', () => {
    const at = (now: Date) =>
      dates(planned(powerdown, null, 'tomorrow-morning', now).plan, 'look-back');
    expect(at(on(1, 22))).toEqual([on(2, 8, 30)]);
    expect(at(on(2, 0, 30))).toEqual([on(2, 8, 30)]);
    expect(at(on(2, 9))).toEqual([on(3, 8, 30)]);
  });

  it('asks "Would another time help?" once, after three missed days in a row', () => {
    const { saved, plan } = planned(sigh, 'once-a-day', null, on(1, 9));
    expect(dates(plan, 'missed')).toEqual([on(4, 11)]);
    const opened = reminderOpened(sigh.reminders, saved, '2027-01-02', on(2, 12));
    expect(dates(plannedReminders(sigh.reminders, opened, on(2, 12)), 'missed')).toEqual([
      on(6, 11),
    ]);
    // Already sent on the 4th: opening one on the 5th does not start a second.
    const after = reminderOpened(sigh.reminders, saved, '2027-01-05', on(5, 12));
    expect(dates(plannedReminders(sigh.reminders, after, on(5, 12)), 'missed')).toEqual([]);
    // And changing the reminders does not either.
    const again = saveReminders(
      sigh.reminders,
      choose(sigh, 'once-a-day', null),
      on(5, 12),
      after,
    )!;
    expect(dates(plannedReminders(sigh.reminders, again, on(5, 12)), 'missed')).toEqual([]);
  });

  it('does not count weekends as missed with weekdays only', () => {
    // Saved Friday evening: Mon, Tue and Wed are missed, so it is asked on Thursday the 7th.
    const { saved, plan } = planned(powerdown, 'weekdays-only', null, on(1, 21));
    expect(saved.daily!.from).toBe('2027-01-04');
    expect(dates(plan, 'missed')).toEqual([on(7, 20, 30)]);
  });

  it('drops the look-back once they have done it', () => {
    const { saved } = planned(sigh, 'once-a-day', 'this-evening', on(1, 9));
    const plan = plannedReminders(sigh.reminders, lookBackDone(saved, on(1, 12)), on(1, 12));
    expect(plan.some((p) => p.id === 'look-back')).toBe(false);
  });

  it('never names a ritual or says what it is for', () => {
    for (const r of [sigh, peace, morning, powerdown]) {
      const words = [r.reminders.daily, r.reminders.missed, ...r.reminders.lookBack.options]
        .flatMap((w) => [w.title, w.body])
        .join(' ');
      expect(words).not.toMatch(/ritual|sigh|peace|safe|powerdown|body|calm/i);
    }
  });

  it('shows their choices again until they are over, and reads them back safely', () => {
    const { saved } = planned(sigh, 'once-a-day', 'this-evening', on(1, 9));
    const back = parseSavedReminders(JSON.parse(JSON.stringify(saved)), sigh.reminders);
    expect(back).toEqual(saved);
    expect(choiceFromSaved(sigh.reminders, back, on(1, 12))).toEqual({
      daily: 'once-a-day',
      times: ['11:00'],
      weekday: null,
      dailyDay: null,
      moment: null,
      momentDay: null,
      momentAt: null,
      lookBack: 'this-evening',
      lookBackAt: '19:30',
      lookBackDay: null,
    });
    expect(choiceFromSaved(sigh.reminders, back, on(9, 12))).toEqual(emptyReminderChoice());
    expect(parseSavedReminders({ daily: { option: 'gone' } }, sigh.reminders)).toBeNull();
  });
});
