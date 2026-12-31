import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RITUAL_PICTURE_SCENES } from '../../../cms/src/schema/documents/guidedExercise';
import { parseGuidedExercise } from './exercise';
import {
  backFrom,
  choiceMessage,
  chooseOption,
  emptyRitualKept,
  isPictureDone,
  isShown,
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
  quoteLines,
  ritualButtons,
  ritualScreen,
  ritualSteps,
  screenHeading,
  switchToggle,
  wordOnCard,
  type Ritual,
  type RitualAnswers,
  type RitualBlock,
  type RitualPicture,
} from './ritual';
import {
  CIRCLE,
  lightStop,
  LIGHT,
  restingAt,
  RITUAL_SCENES,
  touchEnd,
  touchMove,
  touchStart,
  WORD,
} from './ritual-pictures';
import {
  choiceFromSaved,
  chooseDaily,
  chooseLookBack,
  emptyReminderChoice,
  lookBackMoved,
  parseSavedReminders,
  plannedReminders,
  reminderProblem,
  saveReminders,
  withinLimit,
} from './ritual-reminders';

const manifest = JSON.parse(
  readFileSync(new URL('../../../../content/exercises/rituals-v2.json', import.meta.url), 'utf8'),
) as { exercises: { slug: string }[]; practices: { slug: string; freeAccess?: boolean }[] };
const load = (slug: string): Ritual =>
  parseGuidedExercise(manifest.exercises.find((e) => e.slug === slug))!.ritual!;
const mask = load('mask-drop-mirror-ritual');
const micro = load('micro-connection-ritual');
const place = load('i-have-a-place-here');
const today = load('today-i-choose');

const at = (r: Ritual, id: string) => r.screens.find((s) => s.id === id)!;
const pictureOn = (r: Ritual, id: string) =>
  at(r, id).blocks.find((b): b is RitualPicture & RitualBlock => b.type === 'picture')!;
const quotes = (r: Ritual, id: string, answers: RitualAnswers) =>
  at(r, id).blocks.flatMap((b) =>
    b.type === 'quote' && isShown(b.when, answers) ? quoteLines(r, b.lines, answers) : [],
  );
const quiet = (r: Ritual, id: string, answers: RitualAnswers) =>
  ritualButtons(r, at(r, id), answers, true).quiet;

describe('the second four rituals', () => {
  it('all open, with a simple version for older apps', () => {
    expect(manifest.exercises).toHaveLength(4);
    for (const e of manifest.exercises) {
      const exercise = parseGuidedExercise(e)!;
      expect(exercise.steps.length).toBe(ritualSteps(exercise.ritual!).length);
    }
  });

  it('are members only, apart from Today I Choose', () => {
    expect(manifest.practices.filter((p) => p.freeAccess).map((p) => p.slug)).toEqual([
      'today-i-choose',
    ]);
  });

  it('have a look-back only where the document has one', () => {
    expect([mask, micro, place, today].map((r) => r.lookBack)).toEqual([
      'Later that day',
      'Later that day',
      null,
      null,
    ]);
  });

  it('use only pictures the Sanity form knows', () => {
    expect([...RITUAL_PICTURE_SCENES]).toEqual(Object.keys(RITUAL_SCENES));
  });

  it('are not opened with a moment of a picture missing', () => {
    const broken = structuredClone(manifest.exercises[0]) as unknown as {
      ritual: { screens: { blocks: { states?: unknown[] }[] }[] };
    };
    broken.ritual.screens
      .flatMap((s) => s.blocks)
      .find((b) => b.states)!
      .states!.pop();
    expect(parseGuidedExercise(broken)).toBeNull();
  });
});

describe('Mask Drop: the mask', () => {
  const mirror = at(mask, 'let-drop');
  const picture = pictureOn(mask, 'let-drop');

  it('changes the heading, the words and the buttons with each tap, then starts again', () => {
    let answers: RitualAnswers = {};
    const seen: (string | null)[][] = [];
    for (let i = 0; i < 5; i++) {
      seen.push([
        screenHeading(mirror, answers),
        pictureWords(picture, answers).button,
        String(quiet(mask, 'let-drop', answers)),
      ]);
      answers = movePicture(picture, answers);
    }
    const tap = 'Breathe out, then tap to let it go';
    expect(seen).toEqual([
      ['The smile', tap, 'true'],
      ['The watching', tap, 'true'],
      ['The holding', tap, 'true'],
      ['No mask', 'Start again', 'false'],
      ['The smile', tap, 'true'],
    ]);
  });

  it('starts with the whole mask every time, but Carry on keeps it as it was', () => {
    const start = moveTo(mask, newVisit(mask, emptyRitualKept()), 'let-drop');
    const half = { ...start, answers: movePicture(picture, start.answers) };
    expect(backFrom(mask, pauseVisit(mask, half))!.answers.mask).toBe('watching');
    const next = moveTo(mask, half, 'release');
    expect(backFrom(mask, next)!.answers.mask).toBeUndefined();
  });

  it('tells a screen reader what the picture did, the new heading and the new words', () => {
    const after = movePicture(picture, {});
    expect(pictureSpoken(mask, mirror, picture, after)).toBe(
      'The smile has gone. The eyes and the outline are left. The watching Breathe in, and notice the watching. Then let your forehead and eyes soften.',
    );
  });

  it('has a different ending when the mask stayed on', () => {
    const end = ritualScreen(mask, 'look-back-end');
    expect(screenHeading(end, { how: 'noticed' })).toBe('You saw it while you were wearing it.');
    expect(screenHeading(end, { how: 'stayed' })).toBe('It got you through the day.');
  });
});

describe('Micro-Connection: the light', () => {
  const picture = pictureOn(micro, 'closer');
  it('stops beside the circle when it won’t go in, with its own words', () => {
    const near = switchToggle({ light: 'beside' }, 'near');
    expect(pictureWords(picture, near).button).toBe('Breathe out, then tap to rest it nearby');
    expect(quotes(micro, 'closer', near)).toEqual(['“I can let it stand near me.”']);
    const done = movePicture(picture, near);
    expect(pictureWords(picture, done).text).toBe('It’s near. That’s enough today.');
    expect(lightStop(3, true)).toEqual(LIGHT.near);
    expect(pictureWords(picture, switchToggle(done, 'near')).text).toBe('It’s here.');
    expect(lightStop(3, false)).toEqual({ x: 0, y: 0 });
  });
});

describe('I Have a Place Here: the circle', () => {
  it('lights each light a finger reaches, from anywhere, and keeps them between touches', () => {
    let t = touchStart('circle-trace', 0, undefined, CIRCLE.dots[6]!, 0)!;
    t = touchMove(t, CIRCLE.dots[7]!);
    t = touchMove(t, { x: CIRCLE.x, y: CIRCLE.y });
    const lifted = touchEnd(t, false, 1);
    expect(lifted).toEqual({ done: false, mark: '6,7' });
    let again = touchStart('circle-trace', 0, lifted.mark, CIRCLE.dots[0]!, 2)!;
    for (const d of CIRCLE.dots.slice(1)) again = touchMove(again, d);
    expect(again.done).toBe(true);
  });

  it('keeps the lit lights while they pause, and clears them when the screen opens again', () => {
    const ring = pictureOn(place, 'circle');
    const start = moveTo(place, newVisit(place, emptyRitualKept()), 'circle');
    const some = { ...start, answers: markPicture(ring, start.answers, '6,7') };
    const resumed = backFrom(place, pauseVisit(place, some))!;
    expect(litLights(place, ring, resumed.answers)).toEqual([6, 7]);
    expect(moveTo(place, some, 'circle').answers).toEqual({});
  });

  it('settles the light in when it is close, and leaves it where they let go', () => {
    const start = touchStart(
      'circle-enter',
      0,
      undefined,
      restingAt('circle-enter', 0, undefined),
      0,
    );
    const short = touchMove(start!, { x: CIRCLE.self.x - 40, y: CIRCLE.y });
    expect(short.done).toBe(false);
    const left = touchEnd(short, true, 1);
    expect(restingAt('circle-enter', 0, left.mark)).toEqual({ x: CIRCLE.self.x - 40, y: CIRCLE.y });
    expect(touchMove(short, { x: CIRCLE.space.x + 20, y: CIRCLE.y }).done).toBe(true);
    expect(touchStart('circle-enter', 0, undefined, { x: 100, y: 100 }, 0)).toBeNull();
  });

  it('shows the last choice’s words, and one light for each choice', () => {
    const belong = at(place, 'belong');
    const choice = belong.blocks.find((b) => b.type === 'choice')! as Extract<
      RitualBlock,
      { type: 'choice' }
    >;
    const lights = pictureOn(place, 'belong');
    const said = (a: RitualAnswers) => choiceMessage(choice, a);
    let a = chooseOption(place, belong, {}, 'belong', 'a-person');
    a = chooseOption(place, belong, a, 'belong', 'an-animal');
    expect(said(a)).toBe('They never asked what you’d achieved.');
    expect(litLights(place, lights, a)).toEqual([5, 2]);
    a = chooseOption(place, belong, a, 'belong', 'a-person');
    expect(said(a)).toBe('Each light is somewhere you already belong.');
    expect(litLights(place, lights, a)).toEqual([2]);
    a = chooseOption(place, belong, a, 'belong', 'a-place');
    expect(said(a)).toBe('It has never asked you to explain yourself.');
    a = chooseOption(
      place,
      belong,
      chooseOption(place, belong, a, 'belong', 'a-place'),
      'belong',
      'an-animal',
    );
    expect(said(a)).toBe('Choose all that fit. Each one lights up.');
    expect(quiet(place, 'belong', {})).toBe(false);
  });
});

describe('Today I Choose: the feet and the word', () => {
  it('fills the feet after a breath in, and is gentle when they let go too soon', () => {
    const feet = pictureOn(today, 'ground');
    const held = touchStart('feet', 0, undefined, { x: 200, y: 100 }, 1000)!;
    expect(touchEnd(held, true, 2000).done).toBe(false);
    expect(touchEnd(held, true, 4500).done).toBe(true);
    expect(pictureWords(feet, {}, 'during').text).toMatch(/^Keep holding/);
    expect(pictureWords(feet, {}, 'early').text).toMatch(/^Stay a little longer/);
  });

  it('slides the word to either edge and back', () => {
    const middle = { x: 271, y: 95 };
    const go = (x: number) =>
      touchMove(touchStart('word-drift', 0, undefined, middle, 0)!, { x, y: 95 });
    expect(touchEnd(go(300), false, 1)).toEqual({ done: false, mark: undefined });
    const left = touchEnd(go(20), false, 1);
    expect(left).toEqual({ done: true, mark: String(-WORD.edge) });
    const back = touchStart('word-drift', 1, left.mark, { x: 60, y: 95 }, 2)!;
    // Not far enough: gently back to the edge it was at.
    expect(touchEnd(touchMove(back, { x: 90, y: 95 }), false, 3)).toEqual({
      done: false,
      mark: left.mark,
    });
    expect(touchEnd(touchMove(back, { x: 270, y: 95 }), false, 3).done).toBe(true);
    // A quick slide that goes past the middle has still brought it back.
    expect(touchEnd(touchMove(back, { x: 480, y: 95 }), false, 3).done).toBe(true);
    // On One breath it waits where they left it.
    const quick = touchStart('word-return', 0, undefined, { x: 480, y: 95 }, 0)!;
    expect(touchEnd(touchMove(quick, { x: 430, y: 95 }), true, 1).mark).toBe(
      String(WORD.edge - 50),
    );
  });

  it('puts their own word on the card instead of the one they chose, on every card', () => {
    const cards = ['choose', 'moment', 'drift', 'keep', 'one-breath'];
    const words = (a: RitualAnswers) => [
      ...new Set(cards.map((id) => wordOnCard(today, pictureOn(today, id), a))),
    ];
    expect(words({})).toEqual(['my word']);
    expect(words({ word: 'patient' })).toEqual(['patient']);
    expect(words({ word: 'patient', 'own-word': 'curious' })).toEqual(['curious']);
    const again = chooseOption(
      today,
      at(today, 'choose'),
      { 'own-word': 'curious' },
      'word',
      'kind',
    );
    expect(words(again)).toEqual(['kind']);
  });

  it('keeps the word until midnight, and nothing else', () => {
    const evening = new Date(2027, 0, 1, 23, 50);
    const answers = { word: 'patient', when: 'I sit down to eat', autopilot: 'keep-busy' };
    const kept = keepToday(today, answers, emptyRitualKept(), evening)!;
    expect(keepToday(today, answers, kept, evening)).toBeNull();
    const read = (now: Date) =>
      newVisit(
        today,
        parseRitualKept(JSON.parse(JSON.stringify(kept)), today, now.getTime()),
        'start',
        now,
      ).answers;
    expect(read(evening)).toEqual({ word: 'patient' });
    expect(read(new Date(2027, 0, 2, 0, 1))).toEqual({});
    expect(keepToday(mask, { face: 'the-smile' }, emptyRitualKept(), evening)).toBeNull();
  });

  it('is done as soon as the button is tapped, without touching the picture', () => {
    for (const [r, id] of [
      [today, 'ground'],
      [today, 'keep'],
      [today, 'one-breath'],
      [place, 'circle'],
      [place, 'come-in'],
      [place, 'outside'],
      [place, 'one-breath'],
    ] as const) {
      const p = pictureOn(r, id);
      expect(pictureWords(p, {}).button).toBeTruthy();
      expect(isPictureDone(p, movePicture(p, {}))).toBe(true);
    }
  });
});

describe('their reminders', () => {
  const now = new Date(2027, 0, 31, 9);
  const r = place.reminders;
  const pick = (daily: string | null, look: string | null) => {
    let c = emptyReminderChoice();
    if (daily) c = chooseDaily(r, c, daily);
    if (look) c = chooseLookBack(r, c, look);
    return c;
  };
  const dates = (daily: string, from = now) => {
    const saved = saveReminders(r, pick(daily, null), now, null)!;
    return plannedReminders(r, saved, from).flatMap((p) =>
      p.id.startsWith('daily-') && p.trigger.type === 'date' ? [p.trigger.at] : [],
    );
  };

  it('weekly on the same day, monthly on the same date or a shorter month’s last day', () => {
    expect(dates('once-a-week').slice(0, 2)).toEqual([
      new Date(2027, 1, 7, 18),
      new Date(2027, 1, 14, 18),
    ]);
    expect(dates('once-a-month').slice(0, 3)).toEqual([
      new Date(2027, 1, 28, 18),
      new Date(2027, 2, 31, 18),
      new Date(2027, 3, 30, 18),
    ]);
    // They carry on: there are always more ahead, however long ago it was saved.
    expect(dates('once-a-week', new Date(2029, 0, 1)).length).toBeGreaterThan(20);
    expect(dates('once-a-month', new Date(2029, 0, 1)).length).toBeGreaterThan(9);
  });

  it('asks once about another time, after three missed weeks', () => {
    const saved = saveReminders(r, pick('once-a-week', null), now, null)!;
    const missed = plannedReminders(r, saved, now).filter((p) => p.id.startsWith('missed'));
    expect(missed.map((p) => p.trigger)).toEqual([{ type: 'date', at: new Date(2027, 1, 28, 18) }]);
    expect(missed[0]!.opens).toBe('reminders');
    // It comes instead of that week's invitation, not with it.
    const times = plannedReminders(r, saved, now).map((p) =>
      p.trigger.type === 'date' ? p.trigger.at.getTime() : 0,
    );
    expect(new Set(times).size).toBe(times.length);
  });

  it('tomorrow opens the short version, and is never tonight', () => {
    const saved = saveReminders(r, pick(null, 'tomorrow'), new Date(2027, 0, 5, 1), null)!;
    const [only] = plannedReminders(r, saved, new Date(2027, 0, 5, 1));
    expect(only).toMatchObject({ opens: 'quick', trigger: { at: new Date(2027, 0, 6, 10) } });
    expect(lookBackMoved(r, saved, new Date(2027, 0, 5, 1))).toBe(false);
  });

  it('asks for a date before saving, and does not take a time that has gone', () => {
    const c = pick(null, 'on-a-day-i-choose');
    expect(reminderProblem(r, c, now)).toBe('pickDate');
    expect(reminderProblem(r, { ...c, lookBackDay: '2027-01-30' }, now)).toBe('pickLater');
    const good = { ...c, lookBackDay: '2027-03-01' };
    expect(reminderProblem(r, good, now)).toBeNull();
    const saved = saveReminders(r, good, now, null)!;
    expect(new Date(saved.lookBack!.at)).toEqual(new Date(2027, 2, 1, 10));
    const back = parseSavedReminders(JSON.parse(JSON.stringify(saved)), r);
    expect(choiceFromSaved(r, back, now)).toMatchObject({
      lookBack: 'on-a-day-i-choose',
      lookBackDay: '2027-03-01',
    });
  });

  it('keeps the soonest when a phone can hold no more, and never drops a repeating one', () => {
    const weekly = plannedReminders(
      r,
      saveReminders(r, pick('once-a-week', null), now, null)!,
      now,
    );
    const m = mask.reminders;
    const every = plannedReminders(
      m,
      saveReminders(m, chooseDaily(m, emptyReminderChoice(), 'every-day'), now, null)!,
      now,
    );
    const kept = withinLimit([...weekly, ...every], 5);
    expect(kept).toHaveLength(5);
    expect(kept[0]!.trigger.type).toBe('daily');
    expect(kept.some((p) => p.id === weekly[0]!.id)).toBe(true);
  });

  it('never names a ritual or says what it is for', () => {
    for (const x of [mask, micro, place, today]) {
      const words = [x.reminders.daily, x.reminders.missed, ...x.reminders.lookBack.options]
        .flatMap((w) => [w.title, w.body])
        .join(' ');
      expect(words).not.toMatch(/ritual|mask|mirror|kind|circle|belong|drift/i);
    }
  });
});
