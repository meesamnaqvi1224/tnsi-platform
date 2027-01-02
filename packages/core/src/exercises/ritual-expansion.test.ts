import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseGuidedExercise } from './exercise';
import {
  choiceMessage,
  chooseOption,
  emptyRitualKept,
  filledScreen,
  keepFromScreen,
  litLights,
  movePicture,
  moveTo,
  newVisit,
  pictureWords,
  quoteLines,
  ritualButtons,
  screenEyebrow,
  screenHeading,
  type Ritual,
  type RitualAnswers,
  type RitualBlock,
  type RitualPicture,
} from './ritual';
import { pictureLayers, sceneBox } from './ritual-layers';
import { touchEnd, touchMove, touchStart, type RitualScene } from './ritual-pictures';
import {
  canMiss,
  chooseDaily,
  choiceFromSaved,
  emptyReminderChoice,
  parseSavedReminders,
  plannedReminders,
  reminderProblem,
  saveReminders,
} from './ritual-reminders';

const file = new URL('../../../../content/exercises/rituals-v5.json', import.meta.url);
const { exercises, practices } = JSON.parse(readFileSync(file, 'utf8')) as {
  exercises: { slug: string }[];
  practices: { freeAccess?: boolean }[];
};
const load = (slug: string): Ritual => {
  const found = parseGuidedExercise(exercises.find((e) => e.slug === slug));
  if (found?.kind !== 'ritual' || !found.ritual) throw new Error(`${slug} could not be read`);
  return found.ritual;
};
const threshold = load('crossing-the-threshold');
const thread = load('follow-the-thread');
const brave = load('three-brave-steps');
const becoming = load('who-im-becoming');

const screenOf = (ritual: Ritual, id: string) => ritual.screens.find((s) => s.id === id)!;
const block = <T extends RitualBlock['type']>(ritual: Ritual, screen: string, type: T, id = '') =>
  screenOf(ritual, screen).blocks.find(
    (b) => b.type === type && (!id || ('id' in b && b.id === id)),
  ) as Extract<RitualBlock, { type: T }>;
const visitAt = (ritual: Ritual, place: string, answers: RitualAnswers = {}) => {
  const visit = newVisit(ritual, emptyRitualKept());
  return moveTo(ritual, { ...visit, answers: { ...visit.answers, ...answers } }, place);
};

it('are for members only', () => {
  expect(practices).toHaveLength(4);
  expect(practices.some((p) => p.freeAccess)).toBe(false);
});

describe('Crossing the Threshold', () => {
  const seal = screenOf(threshold, 'seal');

  it('uses the stone until they choose, and then the name of what they chose, everywhere', () => {
    expect(screenHeading(filledScreen(threshold, seal, {}), {})).toBe('Hold your stone close.');
    const answers = { item: 'a-key' };
    const shown = filledScreen(threshold, seal, answers);
    expect(shown.heading).toBe('Hold your key close.');
    const picture = shown.blocks.find((b) => b.type === 'picture') as RitualPicture;
    expect(pictureWords(picture, answers).text).toMatch(/^Press and hold your key as/);
    expect(picture.states[0]!.describe).toBe('Your key is gold.');
    expect(
      JSON.stringify(threshold.screens.map((s) => filledScreen(threshold, s, answers))),
    ).not.toMatch(/\{item\}/);
  });

  it('remembers the item for "Hold my small item again"', () => {
    const arrive = screenOf(threshold, 'arrive');
    const kept = keepFromScreen(threshold, arrive, { item: 'a-ring' }, emptyRitualKept(), 0);
    const { answers } = newVisit(threshold, kept, 'again');
    expect(filledScreen(threshold, screenOf(threshold, 'again'), answers).heading).toBe(
      'Your ring is still here.',
    );
    expect(litLights(threshold, block(threshold, 'again', 'picture'), answers)).toEqual([1]);
  });

  it('has one message for several feelings, and its own again when one is left', () => {
    const between = screenOf(threshold, 'between');
    const feelings = block(threshold, 'between', 'choice', 'here');
    const says = (a: RitualAnswers) => choiceMessage(feelings, a);
    const choose = (a: RitualAnswers, id: string) =>
      chooseOption(threshold, between, a, 'here', id);
    expect(says({})).toBe('What’s here? Choose as many as you like.');
    const hope = choose({}, 'hope');
    expect(says(hope)).toMatch(/^Hope can be quiet/);
    const both = choose(hope, 'fear');
    expect(says(both)).toBe('They can all stand here with you.');
    expect(says(choose(both, 'hope'))).toMatch(/^Fear often comes/);
  });

  it('turns "Next" gold for "Not yet" at once, and for "Yes" only when they are through', () => {
    const cross = screenOf(threshold, 'cross');
    const quiet = (a: RitualAnswers) => ritualButtons(threshold, cross, a, true).quiet;
    expect(quiet({})).toBe(true);
    expect(quiet({ cross: 'not-yet' })).toBe(false);
    expect(quiet({ cross: 'yes' })).toBe(true);
    expect(quiet({ cross: 'yes', through: 'through' })).toBe(false);
    // It always works, whatever they choose.
    expect(ritualButtons(threshold, cross, {}, true).main?.to).toBe('seal');
  });

  it('names how they finished', () => {
    const finish = screenOf(threshold, 'finish');
    expect(screenEyebrow(finish, {})).toBe('You came to the doorway');
    expect(screenEyebrow(finish, { cross: 'yes' })).toBe('You came to the doorway');
    expect(screenEyebrow(finish, { cross: 'not-yet' })).toBe('The light stays on');
    expect(screenEyebrow(finish, { cross: 'yes', through: 'through' })).toBe(
      'You came across as yourself',
    );
  });

  it('leaves the item wherever they let it go, until it reaches the doorway', () => {
    const scene = 'threshold-cross';
    const start = touchStart(scene, 0, undefined, { x: 94, y: 210 }, 0)!;
    const part = touchMove(start, { x: 170, y: 190 });
    const left = touchEnd(part, false, 500);
    expect(left.done).toBe(false);
    const again = touchStart(scene, 0, left.mark, part.at, 1000)!;
    expect(again.at).toEqual(part.at);
    expect(touchMove(again, { x: 300, y: 210 }).done).toBe(true);
  });

  it('never dims the light from one moment to the next', () => {
    const light = (scene: RitualScene, state = 0) =>
      pictureLayers(scene, state, false, {
        lit: [],
        at: { x: 0, y: 0 },
        warmth: 0,
        held: false,
        word: '',
      }).find((l) => l.key === 'way')!.opacity;
    const all = [
      light('threshold-faint'),
      ...[0, 1, 2, 3].map((state) => light('threshold-between', state)),
      light('threshold-warm'),
      light('threshold-bright'),
    ];
    expect(all).toEqual([...all].sort((a, b) => a - b));
    expect(light('threshold-cross')).toBe(light('threshold-warm'));
  });

  const r = threshold.reminders;
  const now = new Date(2027, 0, 15, 12);
  const choose = (label: string) =>
    chooseDaily(r, emptyReminderChoice(), r.daily.options.find((o) => o.label === label)!.id);
  const dates = (planned: ReturnType<typeof plannedReminders>) =>
    planned.flatMap((p) => (p.trigger.type === 'date' ? [p.trigger.at] : []));

  it('reminds them once on a date they choose, and never says they missed it', () => {
    const choice = choose('On a date I choose');
    expect(reminderProblem(r, choice, now)).toBe('pickDate');
    expect(reminderProblem(r, { ...choice, dailyDay: '2027-01-15', times: ['11:00'] }, now)).toBe(
      'pickLater',
    );
    const ready = { ...choice, dailyDay: '2027-03-02' };
    expect(reminderProblem(r, ready, now)).toBeNull();
    const saved = saveReminders(r, ready, now, null)!;
    const planned = plannedReminders(r, saved, now);
    expect(planned.map((p) => [p.title, p.opens])).toEqual([
      ['A few minutes for you today', 'start'],
    ]);
    expect(dates(planned)).toEqual([new Date(2027, 2, 2, 18)]);
    expect(canMiss(r, saved)).toBe(false);
    const back = parseSavedReminders(JSON.parse(JSON.stringify(saved)), r);
    expect(choiceFromSaved(r, back, now).dailyDay).toBe('2027-03-02');
    expect(plannedReminders(r, saved, new Date(2027, 2, 3))).toEqual([]);
    expect(choiceFromSaved(r, back, new Date(2027, 2, 3))).toEqual(emptyReminderChoice());
  });

  it('reminds them on the first day of every month', () => {
    const saved = saveReminders(r, choose('First day of each month'), now, null)!;
    const when = dates(plannedReminders(r, saved, now));
    expect(when[0]).toEqual(new Date(2027, 1, 1, 18));
    expect(when.every((d) => d.getDate() === 1)).toBe(true);
    expect(new Set(when.map((d) => d.getMonth())).size).toBe(12);
    expect(canMiss(r, saved)).toBe(true);
    // Saved on the first itself, the next one is a month away.
    const first = new Date(2027, 1, 1, 9);
    const again = saveReminders(r, choose('First day of each month'), first, null)!;
    expect(dates(plannedReminders(r, again, first))[0]).toEqual(new Date(2027, 2, 1, 18));
  });
});

describe('Follow the Thread', () => {
  it('opens the writing box empty to look again or go one more inch, and keeps it otherwise', () => {
    const notice = block(thread, 'whose', 'button');
    expect([notice.to, notice.clears]).toEqual(['notice', 'returns']);
    const visit = visitAt(thread, 'whose', { returns: 'painting' });
    expect(moveTo(thread, visit, notice.to, notice.clears!).answers.returns).toBeFalsy();
    expect(moveTo(thread, visit, 'tug').answers.returns).toBe('painting');
  });

  it('unwinds further on each screen, and never reaches the light', () => {
    const end = (scene: RitualScene) =>
      Math.max(
        ...pictureLayers(scene, 1, true, {
          lit: [],
          at: { x: 0, y: 0 },
          warmth: 0,
          held: false,
          word: '',
        })
          .filter((l) => /^(thread|inch)/.test(l.key))
          .flatMap((l) =>
            l.shape.type === 'path' ? [...l.shape.d.matchAll(/([\d.]+) [\d.]+(?=C|$)/g)] : [],
          )
          .map((m) => Number(m[1])),
      );
    const ends = (
      ['thread-1', 'thread-2', 'thread-3', 'thread-4', 'thread-5', 'thread-inch'] as const
    ).map(end);
    expect(ends).toEqual([...new Set(ends)].sort((a, b) => a - b));
    // The soft edge of the light begins at 471.
    expect(ends.at(-1)).toBeLessThan(450);
  });
});

describe('Three Brave Steps', () => {
  const at = (scene: RitualScene, state: number) => {
    const layers = pictureLayers(scene, state, false, {
      lit: [],
      at: { x: 0, y: 0 },
      warmth: 0,
      held: false,
      word: '',
    });
    const x = (key: string) => layers.find((l) => l.key === key)!.at.x;
    const lit = layers.filter((l) => l.key.startsWith('lit') && l.opacity === 1).length;
    return { gap: x('fear') - x('you'), lit };
  };

  it('keeps You and Fear side by side, and keeps the stone lit when they step back', () => {
    for (const scene of ['steps-first', 'steps-back', 'steps-second', 'steps-third'] as const) {
      expect(at(scene, 0).gap).toBe(35);
      expect(at(scene, 1).gap).toBe(35);
    }
    expect([0, 1, 2].map((s) => at('steps-back', s).lit)).toEqual([1, 1, 1]);
    expect(at('steps-third', 1).lit).toBe(3);
  });

  it('can end after stepping back', () => {
    const stay = block(brave, 'again', 'button');
    expect([stay.to, stay.when]).toEqual(['early', 'back=bank']);
    expect(screenOf(brave, 'early').role).toBe('finish');
  });
});

describe('Who I’m Becoming', () => {
  it('adds the gold outline without taking the first one away', () => {
    const drawn = (done: boolean) =>
      pictureLayers('person-arrive', done ? 1 : 0, done, {
        lit: [],
        at: { x: 0, y: 0 },
        warmth: 0,
        held: false,
        word: '',
      }).map((l) => [l.key, l.opacity]);
    expect(drawn(false)).toContainEqual(['around', 0]);
    expect(drawn(true)).toContainEqual(['around', 1]);
    expect(drawn(true)).toContainEqual(['soft-body', 1]);
  });

  it('shows the choices again after "Start again", and keeps what they wrote', () => {
    const picture = block(becoming, 'arrive', 'picture');
    const { answers } = visitAt(becoming, 'arrive');
    const after: RitualAnswers = { ...movePicture(picture, answers), also: 'calm' };
    expect(after.arrives).toBe('arrived');
    const again = movePicture(picture, after);
    expect(again.arrives).toBeUndefined();
    expect(again.also).toBe('calm');
  });
});

it('keep quotes as they are written', () => {
  const quote = block(becoming, 'soften', 'quote');
  expect(quoteLines(becoming, quote.lines, {})).toEqual([
    '“You’re part of me.',
    'You’re not all of me.”',
  ]);
  expect(sceneBox('threshold-cross')).toEqual(sceneBox('threshold-warm'));
});
