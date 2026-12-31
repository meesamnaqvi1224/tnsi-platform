import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseGuidedExercise } from './exercise';
import {
  chooseOption,
  emptyRitualKept,
  isShown,
  keepFromScreen,
  litLights,
  moveTo,
  newVisit,
  parseRitualKept,
  ritualButtons,
  ritualScreen,
  ritualStartingAnswers,
  ritualSteps,
  type Ritual,
  type RitualAnswers,
  type RitualBlock,
} from './ritual';
import { PICTURE_WIDTH, pictureLayers, sceneBox, stirred } from './ritual-layers';
import {
  isLayeredScene,
  markWhenDone,
  restingAt,
  RITUAL_SCENES,
  touchEnd,
  touchMove,
  touchStart,
  warmthOf,
  type RitualScene,
} from './ritual-pictures';

const manifest = JSON.parse(
  readFileSync(new URL('../../../../content/exercises/rituals-v3.json', import.meta.url), 'utf8'),
) as { exercises: { slug: string }[]; practices: { slug: string; freeAccess?: boolean }[] };
const load = (slug: string): Ritual =>
  parseGuidedExercise(manifest.exercises.find((e) => e.slug === slug))!.ritual!;
const circle = load('circle-trace-of-presence');
const water = load('let-the-water-hold-you');
const hands = load('open-hands');
const stone = load('what-i-pass-on');
const shown = (r: Ritual, id: string, answers: RitualAnswers = {}) =>
  r.screens.find((s) => s.id === id)!.blocks.filter((b) => isShown(b.when, answers));
const scenes = (r: Ritual, id: string, answers: RitualAnswers = {}) =>
  shown(r, id, answers).flatMap((b) => (b.type === 'picture' ? [b.scene] : []));
const layers = (scene: RitualScene, state: number, done: boolean, lit: number[] = []) =>
  pictureLayers(scene, state, done, {
    lit,
    at: restingAt(scene, state, undefined),
    warmth: 0,
    held: false,
    word: '',
  });
const layer = (scene: RitualScene, state: number, done: boolean, key: string, lit?: number[]) =>
  layers(scene, state, done, lit).find((l) => l.key === key)!;

describe('the third set of rituals', () => {
  it('all open, with nothing missing, and are members only', () => {
    for (const e of manifest.exercises) {
      const r = load(e.slug);
      expect(ritualSteps(r), e.slug).toHaveLength(6);
      expect(r.screens).toHaveLength((e as unknown as { ritual: Ritual }).ritual.screens.length);
    }
    expect(manifest.practices.some((p) => p.freeAccess)).toBe(false);
  });

  it('are not opened when a button leads nowhere, or a screen has no way on', () => {
    const raw = manifest.exercises.find((e) => e.slug === 'let-the-water-hold-you')!;
    const change = (from: string, to: string) =>
      parseGuidedExercise(JSON.parse(JSON.stringify(raw).replace(from, to)));
    expect(change('"to":"all-six"', '"to":"nowhere"')?.ritual ?? null).toBeNull();
    expect(change('"text":"Read all six steps"', '"text":""')?.ritual ?? null).toBeNull();
  });
});

describe('Circle Trace of Presence', () => {
  it('shows the hand for a palm or no choice, and the circle alone for anywhere else', () => {
    for (const id of ['here', 'now', 'me', 'one-circle']) {
      expect(scenes(circle, id)).toEqual(['hand-circle']);
      expect(scenes(circle, id, { place: 'my-palm' })).toEqual(['hand-circle']);
      expect(scenes(circle, id, { place: 'my-thigh' })).toEqual(['ring']);
      expect(scenes(circle, id, { place: 'not-on-my-skin' })).toEqual(['ring']);
    }
    const line = (place: string) =>
      shown(circle, 'place', { place }).some((b) => b.type === 'line');
    expect(line('my-thigh')).toBe(true);
    expect(line('not-on-my-skin')).toBe(false);
  });

  it('remembers the place for next time, and nothing else they chose', () => {
    let kept = emptyRitualKept();
    const answers = { place: 'my-thigh', feel: 'about-the-same' };
    for (const s of circle.screens) kept = keepFromScreen(circle, s, answers, kept, 0);
    const back = parseRitualKept(JSON.parse(JSON.stringify(kept)), circle, 0);
    expect(ritualStartingAnswers(circle, back)).toEqual({ place: 'my-thigh' });
    expect(parseRitualKept({ ...kept, chosen: { place: 'elsewhere' } }, circle, 0).chosen).toEqual(
      {},
    );
  });

  it('does nothing when they trace on the screen', () => {
    expect(touchStart('hand-circle', 0, undefined, { x: 271, y: 195 }, 0)).toBeNull();
    expect(touchStart('ring', 0, undefined, { x: 271, y: 90 }, 0)).toBeNull();
  });
});

describe('extra screens', () => {
  it('real water always shows the safety screen first, and "I’m back" counts as finishing', () => {
    expect(water.link).toEqual({ text: 'Real water', to: 'real-water' });
    const b = (id: string) =>
      ritualButtons(
        water,
        water.screens.find((s) => s.id === id)!,
        {},
        true,
      );
    expect(b('real-water')).toMatchObject({
      main: { label: 'Read all six steps', to: 'all-six' },
      second: { label: 'Use the water on the screen', to: 'permission' },
    });
    expect(b('all-six').main).toEqual({ label: 'I’m back', to: 'finish' });
    // Nothing else leads to the six steps.
    expect(JSON.stringify(water).match(/"to":"all-six"/g)).toHaveLength(1);
  });

  it('they can keep it all, once they have held the light', () => {
    const keep = (kept?: string) =>
      shown(hands, 'keep', kept ? { kept } : {}).find((b) => b.type === 'button');
    expect(keep()).toBeUndefined();
    expect(keep('warm')).toMatchObject({ text: 'Keep it all today', to: 'kept-it-all' });
    const early = hands.screens.find((s) => s.id === 'kept-it-all')!;
    expect(ritualButtons(hands, early, {}, true)).toMatchObject({
      main: { label: 'Set my reminders' },
      second: { label: 'Done', to: 'start' },
    });
    // The last step still goes to the usual one.
    expect(ritualScreen(hands, 'finish').id).toBe('finish');
    expect(moveTo(hands, newVisit(hands, emptyRitualKept(), 'keep'), 'kept-it-all').place).toBe(
      'kept-it-all',
    );
  });
});

describe('pictures', () => {
  /** The empty edge round a drawn shape. */
  const ROOM = 11;
  const all = (Object.keys(RITUAL_SCENES) as RitualScene[]).filter(isLayeredScene);

  it('keep every layer inside the picture when nothing is moving, and never repeat a name', () => {
    for (const scene of all) {
      RITUAL_SCENES[scene].touch.forEach((_, state, touch) => {
        const drawn = layers(scene, state, touch[state] === null, [0, 1, 2, 3, 4, 5]);
        expect(new Set(drawn.map((l) => l.key)).size, scene).toBe(drawn.length);
        for (const l of drawn.filter((x) => x.opacity > 0)) {
          const w = (l.shape.type === 'ellipse' ? l.shape.rx : l.shape.w / 2 - ROOM) * l.scale;
          const h = (l.shape.type === 'ellipse' ? l.shape.ry : l.shape.h / 2 - ROOM) * l.scale;
          const place = `${scene} ${state} ${l.key}`;
          expect(l.at.x - w, place).toBeGreaterThanOrEqual(-1);
          expect(l.at.x + w, place).toBeLessThanOrEqual(PICTURE_WIDTH + 1);
          expect(l.at.y - h, place).toBeGreaterThanOrEqual(-1);
          expect(l.at.y + h, place).toBeLessThanOrEqual(sceneBox(scene).height + 6);
        }
      });
    }
  });

  it('one light or ripple for each choice, and the stone warms for any choice', () => {
    const pick = (r: Ritual, id: string, choice: string, ...options: string[]) => {
      const screen = r.screens.find((s) => s.id === id)!;
      const { blocks } = screen;
      const c = blocks.find((b) => b.type === 'choice') as RitualBlock & { type: 'choice' };
      const p = blocks.find((b) => b.type === 'picture') as RitualBlock & { type: 'picture' };
      let a: RitualAnswers = {};
      for (const o of options) a = chooseOption(r, screen, a, c.id, o);
      expect(c.id).toBe(choice);
      return litLights(r, p, a);
    };
    const lit = pick(hands, 'see', 'have', 'time', 'not-much');
    expect(lit).toEqual([0, 5]);
    const on = layers('hands-collect', 0, true, lit).filter((l) => /^light-\d$/.test(l.key));
    expect(on.map((l) => l.opacity)).toEqual([1, 0, 0, 0, 0, 1]);
    const three = pick(stone, 'ripples', 'carries', 'a-child', 'a-friend', 'i-cant-tell');
    const rings = layers('stone-ripples', 0, true, three).filter((l) => l.key.startsWith('rip'));
    expect(rings.filter((l) => l.opacity > 0)).toHaveLength(3);
    expect(layer('stone-warm', 0, true, 'stone').opacity).toBe(0);
    expect(
      layer('stone-warm', 0, true, 'stone', pick(stone, 'remember', 'who', 'nobody-did')).opacity,
    ).toBe(1);
  });

  it('water: ripples start where they touched, or in the middle with the button', () => {
    const t = touchStart('water-first', 0, undefined, { x: 200, y: 90 }, 0)!;
    const { done, mark } = touchEnd(t, true, 100);
    expect(done).toBe(true);
    expect(restingAt('water-first', 1, mark)).toEqual({ x: 200, y: 90 });
    expect(restingAt('water-first', 1, undefined)).toEqual({ x: PICTURE_WIDTH / 2, y: 84 });
  });

  it('warming takes about two slow journeys, keeps its warmth, and is no quicker in a hurry', () => {
    const cross = (mark: string | undefined, ms: number) => {
      let t = touchStart('water-warm', 0, mark, { x: 40, y: 84 }, 0)!;
      let slow = true;
      for (let i = 1; i <= 46 && !t.done; i++) {
        t = touchMove(t, { x: 40 + i * 10, y: 84 }, (i * ms) / 46);
        slow &&= !t.fast;
      }
      return { t, slow };
    };
    const once = cross(undefined, 2500);
    expect(once.slow).toBe(true);
    expect(once.t.done).toBe(false);
    const lifted = touchEnd(once.t, true, 2600);
    expect(lifted.done).toBe(false);
    expect(warmthOf(lifted.mark)).toBeGreaterThan(0.4);
    const twice = cross(cross(lifted.mark, 2500).t.mark, 2500);
    expect(twice.t.done).toBe(true);
    // The ripples stay where the finger was.
    expect(markWhenDone(twice.t)).toBeDefined();
    const rushed = cross(undefined, 200);
    expect(rushed.slow).toBe(false);
    expect(warmthOf(rushed.t.mark)).toBeLessThan(0.15);
    expect(stirred({ warmth: 0.5, speed: 0, fast: false }, 0, 0).warmth).toBe(0.5);
  });

  const slide = (scene: RitualScene, state: number, dx: number, dy: number, mark?: string) => {
    const from = restingAt(scene, state, mark);
    const t = touchStart(scene, state, mark, from, 0)!;
    const moved = touchMove(t, { x: from.x + dx, y: from.y + dy }, 500);
    return { now: moved.done, ...touchEnd(moved, true, 600) };
  };

  it('what they slide stays where they leave it until it arrives', () => {
    const cases: [RitualScene, number, number, number][] = [
      ['water-drain', 0, 0, 120],
      ['hands-give', 0, 0, -65],
      ['hands-return', 0, 0, 138],
      ['stone-away', 0, 122, 0],
      ['stone-water', 0, 0, 101],
    ];
    for (const [scene, state, dx, dy] of cases) {
      const half = slide(scene, state, dx / 2, dy / 2);
      expect(half.now, scene).toBe(false);
      expect(half.done, scene).toBe(false);
      const rest = restingAt(scene, state, undefined);
      const left = restingAt(scene, state, half.mark);
      expect(Math.hypot(left.x - rest.x, left.y - rest.y), scene).toBeGreaterThan(20);
      expect(slide(scene, state, dx / 2, dy / 2, half.mark).now, scene).toBe(true);
    }
  });

  it('the light goes away in any direction, or gently back if they hardly moved it', () => {
    for (const [dx, dy] of [
      [0, -140],
      [160, 0],
      [-160, -40],
    ] as const) {
      expect(slide('hands-away', 0, dx, dy)).toMatchObject({ now: false, done: true });
    }
    expect(slide('hands-away', 0, 30, -20)).toMatchObject({ done: false, mark: undefined });
    const far = restingAt('hands-away', 1, slide('hands-away', 0, 160, 0).mark);
    expect(far.x).toBeGreaterThan(400);
    expect(layer('hands-away', 1, false, 'light').opacity).toBeLessThan(0.5);
    expect(layer('hands-away', 2, true, 'light')).toMatchObject({ opacity: 1 });
  });

  it('the gold light and the grey stone never disappear', () => {
    expect(layer('hands-give', 1, true, 'light').opacity).toBe(1);
    expect(layer('hands-give', 1, true, 'small-light').opacity).toBe(0);
    expect(layer('stone-away', 1, true, 'grey').opacity).toBeGreaterThan(0.3);
  });

  it('a breath counts when held for most of it, and is not an error when it is not', () => {
    for (const scene of ['water-hold', 'hands-hold', 'stone-hold'] as const) {
      const t = touchStart(scene, 0, undefined, { x: 271, y: 80 }, 0)!;
      expect(touchEnd(t, true, 1500).done).toBe(false);
      expect(touchEnd(t, true, 3500).done).toBe(true);
    }
  });
});

describe('reminders', () => {
  it('never name a ritual or say what it is for', () => {
    for (const r of [circle, water, hands, stone]) {
      const m = r.reminders;
      const words = [m.daily, m.missed, ...m.lookBack.options].flatMap((w) => [w.title, w.body]);
      expect(words.join(' ')).not.toMatch(/ritual|circle|water|hands|stone|legacy|worr/i);
    }
  });
});
