import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseGuidedExercise } from './exercise';
import {
  boxWords,
  emptyRitualKept,
  keepFromScreen,
  keepToday,
  moveTo,
  newVisit,
  parseRitualKept,
  placeAfterBegin,
  ritualButtons,
  ritualScreen,
  ritualStartingAnswers,
  tickedLines,
  tickLine,
  writeWords,
  writtenAnswers,
  type Ritual,
  type RitualAnswers,
} from './ritual';
import { circleCards, circleChoice, circleWaiting, nextMorning } from './ritual-circle';
import {
  lookBackDone,
  parseSavedReminders,
  plannedReminders,
  ritualDone,
  saveCircleReminders,
  type SavedReminders,
} from './ritual-reminders';

const { exercises } = JSON.parse(
  readFileSync(new URL('../../../../content/exercises/rituals-v4.json', import.meta.url), 'utf8'),
) as { exercises: { slug: string }[] };
const ritual: Ritual = parseGuidedExercise(
  exercises.find((e) => e.slug === 'daily-mantra-mirror-work'),
)!.ritual!;
const { reminders } = ritual;
const circle = reminders.circle!;
const screen = (id: string) => ritual.screens.find((s) => s.id === id)!;

// Wednesday
const day = (n: number, time = '09:00') => new Date(`2026-12-${30 + n}T${time}:00`);
const save = (now: Date, done: string | null, change = {}): SavedReminders =>
  saveCircleReminders(circle, { ...circleChoice(circle, null), ...change }, now, done, null);
const planned = (saved: SavedReminders, now: Date) =>
  plannedReminders(reminders, saved, now).map((p) => ({
    id: p.id,
    title: p.title,
    opens: p.opens,
    at: p.trigger.type === 'date' ? p.trigger.at : null,
  }));
const TODAY = '2026-12-30';

describe('the morning and evening reminders', () => {
  it('begin with this evening when the morning is done, each sent once more an hour later', () => {
    const next = planned(save(day(0), TODAY), day(0));
    expect(next.slice(0, 4)).toEqual([
      {
        id: 'evening-2026-12-30',
        title: 'One minute for you',
        opens: 'look-back',
        at: day(0, '20:30'),
      },
      {
        id: 'evening-2026-12-30-again',
        title: 'One minute for you',
        opens: 'look-back',
        at: day(0, '21:30'),
      },
      { id: 'morning-2026-12-31', title: 'Good morning', opens: 'begin', at: day(1, '07:30') },
      {
        id: 'morning-2026-12-31-again',
        title: 'Good morning',
        opens: 'begin',
        at: day(1, '08:30'),
      },
    ]);
  });

  it('send no evening one until the morning is done, or once the evening is', () => {
    const saved = save(day(0), null);
    const evenings = (s: SavedReminders) =>
      planned(s, day(0)).filter((p) => p.id.startsWith('evening')).length;
    expect(evenings(saved)).toBe(0);
    const morningDone = ritualDone(saved, day(0));
    expect(evenings(morningDone)).toBe(2);
    expect(evenings(lookBackDone(morningDone, day(0)))).toBe(0);
  });

  it('change their words after a missed day, and ask about the time after three', () => {
    const next = planned(save(day(0), TODAY, { again: 'leave' }), day(0)).filter((p) =>
      p.id.startsWith('morning'),
    );
    expect(next.slice(0, 5).map((p) => [p.title, p.opens])).toEqual([
      ['Good morning', 'begin'],
      ['Start from here', 'begin'],
      ['Start from here', 'begin'],
      ['Would another time help?', 'reminders'],
      ['Start from here', 'begin'],
    ]);
  });

  it('start again from "Good morning" once they come back', () => {
    const saved = ritualDone(save(day(0), TODAY), new Date('2027-01-03T10:00:00'));
    const next = planned(saved, new Date('2027-01-03T10:00:00'));
    expect(next.find((p) => p.id.startsWith('morning'))?.title).toBe('Good morning');
  });

  it('leave out the weekend when they ask, and stop after four weeks', () => {
    const next = planned(save(day(0), TODAY, { days: 'weekdays-only', again: 'leave' }), day(0));
    const mornings = next.filter((p) => p.id.startsWith('morning')).map((p) => p.at!);
    expect(mornings.every((d) => d.getDay() > 0 && d.getDay() < 6)).toBe(true);
    expect(mornings).toHaveLength(20);
    expect(next.at(-1)).toEqual({
      id: 'ended',
      title: 'You’ve reached four weeks.',
      opens: 'reminders',
      at: new Date('2027-01-28T07:30:00'),
    });
  });

  it('never show their rule or their words', () => {
    const all = JSON.stringify(plannedReminders(reminders, save(day(0), TODAY), day(0)));
    expect(all).not.toMatch(/rule|mantra|mirror/i);
  });

  it('come back from the phone as they were, and are dropped when they no longer fit', () => {
    const saved = save(day(0), TODAY);
    const back = parseSavedReminders(JSON.parse(JSON.stringify(saved)), reminders);
    expect(back).toEqual(saved);
    const odd = { ...saved, circle: { ...saved.circle!, evening: '25:00' } };
    expect(parseSavedReminders(odd, reminders)).toBeNull();
  });

  it('are listed as they will arrive', () => {
    const cards = (done: string | null, now: Date) =>
      circleCards(circle, reminders.missed, save(now, done).circle!, done, now).map(
        (c) => `${c.heading} ${c.at}`,
      );
    expect(cards(TODAY, day(0))).toEqual([
      'This evening 20:30',
      'Tomorrow morning 07:30',
      'If you’ve missed a day 07:30',
      'If you’ve missed three days 07:30',
    ]);
    // Set before today's morning is done: neither "this evening" nor "tomorrow" is certain yet.
    expect(cards(null, day(0, '06:00')).slice(0, 2)).toEqual([
      'Every evening 20:30',
      'Every morning 07:30',
    ]);
  });
});

describe('what waits on the first screen when notifications are off', () => {
  const { circle: saved } = save(day(0), TODAY);
  it('is the part that is due, and nothing before it is', () => {
    expect(circleWaiting(circle, saved!, TODAY, day(0, '20:00'))).toBeNull();
    expect(circleWaiting(circle, saved!, TODAY, day(0, '20:31'))?.opens).toBe('look-back');
    expect(circleWaiting(circle, saved!, TODAY, day(1, '07:00'))).toBeNull();
    expect(circleWaiting(circle, saved!, TODAY, day(1, '12:00'))?.opens).toBe('begin');
    expect(circleWaiting(circle, saved!, '2026-12-31', day(1, '12:00'))).toBeNull();
    expect(circleWaiting(circle, saved!, TODAY, new Date('2027-02-10T12:00:00'))).toBeNull();
  });

  it('says when the next morning is', () => {
    expect(nextMorning(circle, saved!, day(0))?.tomorrow).toBe(true);
    const weekdays = save(new Date('2027-01-01T09:00:00'), '2027-01-01', { days: 'weekdays-only' });
    const next = nextMorning(circle, weekdays.circle!, new Date('2027-01-01T21:00:00'))!;
    expect([next.tomorrow, next.day.getDay()]).toEqual([false, 1]);
  });
});

describe('the ritual itself', () => {
  it('asks for the old rule on the first morning only', () => {
    const kept = emptyRitualKept();
    expect(placeAfterBegin(ritual, { ...kept, seenWhy: true })).toBe('old-rule');
    expect(placeAfterBegin(ritual, { ...kept, seenWhy: true, seenFirst: true })).toBe('arrive');
  });

  it('takes a rule in their own words, and does not keep what they typed there', () => {
    const visit = newVisit(ritual, emptyRitualKept(), 'old-rule');
    const answers = writeWords(
      screen('old-rule'),
      { ...visit.answers, rule: 'achieve' },
      'own-rule',
      'look after everyone',
    );
    expect(answers.rule).toBeUndefined();
    expect(moveTo(ritual, { ...visit, answers }, 'arrive').answers.rule).toBe('my-own-words');
    const kept = keepFromScreen(ritual, screen('old-rule'), answers, emptyRitualKept(), +day(0));
    expect(kept.chosen).toEqual({ rule: 'my-own-words' });
    expect(JSON.stringify(kept)).not.toContain('look after');
  });

  it('moves on a week every seven days, and stays on the last', () => {
    const kept = keepFromScreen(ritual, screen('arrive'), {}, emptyRitualKept(), +day(0));
    expect(kept.firstDay).toBe(TODAY);
    const week = (d: string) => ritualStartingAnswers(ritual, kept, new Date(`${d}T07:30:00`)).week;
    expect(week('2026-12-30')).toBe('week-1');
    expect(week('2027-01-05')).toBe('week-1');
    expect(week('2027-01-06')).toBe('week-2');
    expect(week('2027-01-20')).toBe('week-4');
    expect(week('2027-06-01')).toBe('week-4');
  });

  it('skips the question for the "no" when the body says yes', () => {
    const next = (says: string) => ritualButtons(ritual, screen('say'), { says }, true).main?.to;
    expect(next('yes')).toBe('find');
    expect(next('partly')).toBe('ask');
    expect(next('no')).toBe('ask');
  });

  it('shows today’s words and act back, their own first, and the act that evening', () => {
    const card = (answers: RitualAnswers) => {
      const b = screen('finish').blocks.find((x) => x.type === 'answers')!;
      return b.type === 'answers'
        ? writtenAnswers(ritual, b.items, answers).map((w) => w.value)
        : [];
    };
    const list = { week: 'week-2', 'words-2': 'willing', act: 'leave-one-thing-unfinished' };
    expect(card(list)).toEqual([
      '“I’m willing to notice when I’m running low.”',
      'Leave one thing unfinished',
    ]);
    expect(card({ ...list, 'own-act': 'ring my sister' })[1]).toBe('ring my sister');

    const kept = keepToday(ritual, list, emptyRitualKept(), day(0))!;
    const later = (now: Date) =>
      boxWords(
        ritual,
        'This morning you chose: {act}.',
        ritualStartingAnswers(ritual, parseRitualKept(kept, ritual, +now), now),
      );
    expect(later(day(0, '20:30'))).toBe('This morning you chose: leave one thing unfinished.');
    expect(later(day(1, '20:30'))).toBeNull();
  });

  it('offers reminders at the finish only until they are set', () => {
    const buttons = (canRemind: boolean) => ritualButtons(ritual, screen('finish'), {}, canRemind);
    expect(buttons(true).main?.label).toBe('Set my reminders');
    expect(buttons(false)).toMatchObject({ main: { label: 'Done' }, second: null });
  });

  it('has a shorter version with no button on the first screen', () => {
    expect(ritual.short).toBeNull();
    expect(ritualScreen(ritual, 'quick').id).toBe('shorter');
  });

  it('ticks and unticks', () => {
    const one = tickLine(tickLine({}, 'arrived', 0), 'arrived', 2);
    expect(tickedLines(one, 'arrived')).toEqual([0, 2]);
    expect(tickedLines(tickLine(one, 'arrived', 0), 'arrived')).toEqual([2]);
  });
});
