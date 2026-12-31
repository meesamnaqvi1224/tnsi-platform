import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseGuidedExercise } from './exercise';
import {
  chooseOption,
  isShown,
  moveTo,
  newVisit,
  emptyRitualKept,
  placeToOpen,
  ritualButtons,
  wordOnCard,
  type RitualAnswers,
  type RitualPicture,
} from './ritual';
import { paperLines } from './ritual-layers';
import { touchEnd, touchMove, touchStart } from './ritual-pictures';
import {
  chooseDaily,
  chooseLookBack,
  choiceFromSaved,
  emptyReminderChoice,
  lookBackMoved,
  parseSavedReminders,
  plannedReminders,
  saveReminders,
} from './ritual-reminders';

const { exercises } = JSON.parse(
  readFileSync(new URL('../../../../content/exercises/rituals-v4.json', import.meta.url), 'utf8'),
) as { exercises: { slug: string }[] };
const raw = exercises.find((e) => e.slug === 'unsubscribe-ritual')!;
const ritual = parseGuidedExercise(raw)!.ritual!;
const screen = (id: string) => ritual.screens.find((s) => s.id === id)!;
const types = (answers: RitualAnswers) =>
  screen('unsubscribe')
    .blocks.filter((b) => isShown(b.when, answers))
    .map((b) => b.type);
const paper = screen('unsubscribe').blocks.find((b): b is RitualPicture => b.type === 'picture')!;

describe('Unsubscribe Ritual', () => {
  it('has no short version, and nothing opens one', () => {
    expect(ritual.short).toBeNull();
    expect(ritual.screens.some((s) => s.role === 'quick')).toBe(false);
    expect(placeToOpen(ritual, 'quick')).toBe('start');
    expect(placeToOpen(ritual, 'look-back')).toBe('look-back');
  });

  it('shows the paper only for an expectation, something else, or nothing chosen', () => {
    expect(types({})).toEqual(['text', 'picture', 'input', 'guide']);
    for (const what of ['an-expectation', 'something-else']) {
      expect(types({ what })).toEqual(['label', 'text', 'picture', 'input', 'guide']);
      // Once it is out of the room the box goes; the words stay on the paper.
      expect(types({ what, paper: 'out' })).toEqual(['label', 'text', 'picture', 'guide']);
    }
    for (const what of ['a-social-account', 'a-task', 'a-group-chat', 'a-subscription']) {
      expect(types({ what })).toEqual(['label', 'text', 'line']);
    }
  });

  it('keeps “I’ve done it” an outline until the paper is out, and gold where there is no paper', () => {
    const quiet = (a: RitualAnswers) => ritualButtons(ritual, screen('unsubscribe'), a, true).quiet;
    expect(quiet({})).toBe(true);
    expect(quiet({ paper: 'out' })).toBe(false);
    expect(quiet({ what: 'a-task' })).toBe(false);
  });

  it('“Choose something smaller” goes back with nothing chosen', () => {
    let visit = newVisit(ritual, emptyRitualKept(), 'choose');
    const answers = chooseOption(ritual, screen('choose'), visit.answers, 'what', 'an-expectation');
    visit = moveTo(ritual, { ...visit, answers: { ...answers, kept: 'x' } }, 'not-yet');
    const { main, second } = ritualButtons(ritual, screen('not-yet'), visit.answers, true);
    expect([main, second]).toEqual([
      { label: 'Choose something smaller', to: 'choose', clears: 'what' },
      { label: 'Finish for today', to: 'finish' },
    ]);
    expect(moveTo(ritual, visit, main!.to, main!.clears).answers).toEqual({ kept: 'x' });
  });

  it('is not opened when a rule names an answer that does not exist', () => {
    const changed = JSON.stringify(raw).replace('&paper!=out', '&nothing!=out');
    expect(parseGuidedExercise(JSON.parse(changed))?.ritual ?? null).toBeNull();
  });
});

describe('the paper and the door', () => {
  it('has their words on two short lines, shortened with “…”', () => {
    expect(wordOnCard(ritual, paper, { handing: ' always being the strong one ' })).toBe(
      'always being the strong one',
    );
    expect(wordOnCard(ritual, paper, {})).toBe('');
    expect(paperLines('')).toEqual([]);
    expect(paperLines('guilt')).toEqual(['guilt']);
    expect(paperLines('always being the strong one')).toEqual(['always being', 'the strong one']);
    const long = paperLines('always being the strong one for everybody else in the family');
    expect(long).toHaveLength(2);
    expect(long[1]).toMatch(/…$/);
    expect(paperLines('Donaudampfschifffahrt')[0]).toMatch(/^.{1,14}…$/);
    for (const line of long) expect(line.length).toBeLessThanOrEqual(15);
  });

  it('settles at the door, and waits where it is left if they let go sooner', () => {
    const start = touchStart('paper-door', 0, undefined, { x: 60, y: 110 }, 0)!;
    const part = touchMove(start, { x: 200, y: 140 });
    expect(part).toMatchObject({ done: false, at: { x: 267 } });
    const { done, mark } = touchEnd(part, true, 100);
    expect(done).toBe(false);
    const again = touchStart('paper-door', 0, mark, { x: 267, y: 110 }, 200)!;
    expect(touchMove(again, { x: 420, y: 110 }).done).toBe(true);
    // The door itself is not what moves.
    expect(touchStart('paper-door', 0, undefined, { x: 460, y: 110 }, 0)).toBeNull();
  });
});

describe('reminders on a day they choose', () => {
  const r = ritual.reminders;
  // Wednesday 30 December 2026.
  const now = new Date(2026, 11, 30, 19, 0);
  const weekly = (weekday?: number) => {
    const choice = chooseDaily(r, emptyReminderChoice(), 'once-a-week');
    return saveReminders(r, weekday === undefined ? choice : { ...choice, weekday }, now, null)!;
  };
  const dates = (saved: ReturnType<typeof weekly>, at = now) =>
    plannedReminders(r, saved, at).flatMap((p) =>
      p.id.startsWith('daily-') && p.trigger.type === 'date' ? [p.trigger.at] : [],
    );

  it('starts with Sunday at 18:00, and comes every week from the next one', () => {
    expect(chooseDaily(r, emptyReminderChoice(), 'once-a-week')).toMatchObject({
      weekday: 0,
      times: ['18:00'],
    });
    expect(dates(weekly())[0]).toEqual(new Date(2027, 0, 3, 18, 0));
    expect(dates(weekly())[1]).toEqual(new Date(2027, 0, 10, 18, 0));
  });

  it.each([0, 1, 2, 3, 4, 5, 6])(
    'on weekday %i, the first is within the next seven days',
    (day) => {
      const [first] = dates(weekly(day));
      expect(first!.getDay()).toBe(day);
      const days = Math.round((first!.getTime() - now.getTime()) / 864e5);
      expect(days).toBeGreaterThanOrEqual(1);
      expect(days).toBeLessThanOrEqual(7);
    },
  );

  it('asks about another day in place of the fourth when three were missed', () => {
    const planned = plannedReminders(r, weekly(), now);
    const missed = planned.find((p) => p.id === 'missed')!;
    expect(missed.trigger).toEqual({ type: 'date', at: new Date(2027, 0, 24, 18, 0) });
    expect(dates(weekly())).not.toContainEqual(new Date(2027, 0, 24, 18, 0));
  });

  it('shows the same day again when they come back to change it, and keeps it when saved again', () => {
    const saved = parseSavedReminders(JSON.parse(JSON.stringify(weekly(5))), r)!;
    const later = new Date(2027, 0, 13, 9, 0);
    const choice = choiceFromSaved(r, saved, later);
    expect(choice).toMatchObject({ daily: 'once-a-week', weekday: 5, times: ['18:00'] });
    const again = saveReminders(r, choice, later, saved)!;
    expect(dates(again, later)[0]).toEqual(new Date(2027, 0, 15, 18, 0));
  });

  it('looks back three or six days from the day they save', () => {
    for (const [id, day] of [
      ['in-three-days', 2],
      ['in-six-days', 5],
    ] as const) {
      const saved = saveReminders(r, chooseLookBack(r, emptyReminderChoice(), id), now, null)!;
      expect(new Date(saved.lookBack!.at)).toEqual(new Date(2027, 0, day, 19, 30));
      expect(lookBackMoved(r, saved, now)).toBe(false);
    }
  });
});
