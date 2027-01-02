/**
 * The pictures some rituals are done with: a mask that fades, a light that comes closer, feet that
 * fill, a word that drifts, and a circle with a place in it. Traced from the screens in Caroline's
 * "Rituals for App Developer". The shapes, how each one is touched and how far is far enough are here,
 * so the website and the app draw and behave the same. The words are content (see `picture` in ./ritual).
 *
 * Every movement also has a button that does the same thing. Nothing is timed, scored or an error.
 *
 * The later pictures (the hands, the water, the stone) are lists of layers: see ./ritual-layers.
 */
import { onWater, PICTURE_WIDTH, sceneBox, sceneTrack, stirred, tapSpot } from './ritual-layers';

/** What a finger does to the picture; `null` where only the button moves it on. */
export type RitualTouch =
  'tap' | 'hold' | 'trace' | 'slide-in' | 'slide-away' | 'slide-back' | 'slide' | 'stir';

type Scene = {
  /** One per state, in order. The last state is "done". */
  touch: (RitualTouch | null)[];
  /** The button is the plain way to do it rather than the main one, so it is an outline. */
  softButton?: boolean;
  /** Drawn from the layers in ./ritual-layers. */
  layers?: boolean;
};

export const RITUAL_SCENES = {
  mask: { touch: [null, null, null, null] },
  light: { touch: [null, null, null, null] },
  feet: { touch: ['hold', null] },
  /** The card with their word, just shown. */
  word: { touch: [null] },
  'word-drift': { touch: ['slide-away', 'slide-back', null], softButton: true },
  'word-keep': { touch: ['tap', null] },
  /** The word starts at the edge. */
  'word-return': { touch: ['slide-back', null], softButton: true },
  'circle-trace': { touch: ['trace', null], softButton: true },
  'circle-outside': { touch: ['tap', null] },
  /** One light for each thing they have chosen. */
  'circle-belong': { touch: [null] },
  'circle-enter': { touch: ['slide-in', null], softButton: true },
  'circle-stay': { touch: ['tap', 'tap', 'tap', null] },
  /** Their light in its place, just shown. */
  'circle-in': { touch: [null] },
  /** An open hand, with and without the small circle on it, and the circle by itself. */
  hand: { touch: [null], layers: true },
  'hand-circle': { touch: [null], layers: true },
  ring: { touch: [null], layers: true },
  /** A bowl of water. It is a little warmer each time they touch, warm, hold or thank it. */
  'water-first': { touch: ['tap', null], layers: true },
  'water-warm': { touch: ['stir', null], softButton: true, layers: true },
  'water-hold': { touch: ['hold', 'hold', 'hold', null], layers: true },
  'water-thanks': { touch: ['tap', null], layers: true },
  'water-drain': { touch: ['slide', null], softButton: true, layers: true },
  'water-breath': { touch: ['tap', null], layers: true },
  /** A small gold light that gains a ring with each breath. */
  'water-light': { touch: ['tap', 'tap', 'tap', null], layers: true },
  /** Two open hands and a light. In `collect`, one light for each thing they have chosen. */
  'hands-collect': { touch: [null], layers: true },
  'hands-tap': { touch: ['tap', null], layers: true },
  'hands-away': { touch: ['slide', 'slide', null], softButton: true, layers: true },
  'hands-hold': { touch: ['hold', null], layers: true },
  /** A small light lifts once they have chosen what to give. */
  'hands-offer': { touch: [null], layers: true },
  'hands-give': { touch: ['slide', null], softButton: true, layers: true },
  'hands-return': { touch: ['slide', null], softButton: true, layers: true },
  'hands-still': { touch: [null], layers: true },
  /** A stone. Grey until they choose, in `warm`; one ripple for each choice, in `ripples`. */
  'stone-warm': { touch: [null], layers: true },
  'stone-hold': { touch: ['hold', null], layers: true },
  'stone-ripples': { touch: [null], layers: true },
  'stone-away': { touch: ['slide', null], softButton: true, layers: true },
  stone: { touch: [null], layers: true },
  'stone-water': { touch: ['slide', null], softButton: true, layers: true },
  /** A piece of paper with their words on it, and an open door to slide it out of. */
  'paper-door': { touch: ['slide', null], softButton: true, layers: true },
  /** Someone standing on the ground: just the ground, roots that grow three times, roots round a stone. */
  'earth-stand': { touch: [null], layers: true },
  'earth-roots': { touch: [null, null, null, null], layers: true },
  'earth-stone': { touch: [null], layers: true },
  /** A circle resting on the ground, which gives a little under it. */
  held: { touch: [null], layers: true },
  /** A circle that grows for a breath in and settles for a longer breath out, again and again. */
  breath: { touch: [null], layers: true },
  /** Two palms pressed together; with arrows, rubbed. */
  'palms-together': { touch: [null], layers: true },
  'palms-rub': { touch: [null], layers: true },
  /** Two open hands, warmer each time, and gold at the end. */
  'palms-open': { touch: [null], layers: true },
  'palms-warm': { touch: [null], layers: true },
  'palms-warmer': { touch: [null], layers: true },
  'palms-gold': { touch: [null], layers: true },
  /** A hand holding a piece of fabric, with and without its scent. */
  'fabric-scent': { touch: [null], layers: true },
  fabric: { touch: [null], layers: true },
  /** A soft puff of breath, large and small. */
  puff: { touch: [null], layers: true },
  'puff-small': { touch: [null], layers: true },
  /** A door, closed and open. */
  'door-closed': { touch: [null], layers: true },
  'door-closed-small': { touch: [null], layers: true },
  'door-open': { touch: [null], layers: true },
  mirror: { touch: [null], layers: true },
  heart: { touch: [null], layers: true },
  /** An open door with light beyond it, brighter as they go on, and the small item they carry. */
  'threshold-faint': { touch: [null], layers: true },
  'threshold-between': { touch: [null, null, null, null], layers: true },
  'threshold-warm': { touch: [null], layers: true },
  'threshold-cross': { touch: ['slide', null], softButton: true, layers: true },
  'threshold-bright': { touch: [null], layers: true },
  /** The item by itself: grey until it is held, and gold from then on. */
  'item-warm': { touch: ['hold', null], layers: true },
  'item-hold': { touch: ['hold', null], layers: true },
  /** A gold thread that unwinds a little further on each screen, and a soft light. */
  'thread-1': { touch: [null], layers: true },
  'thread-2': { touch: [null], layers: true },
  'thread-3': { touch: [null], layers: true },
  'thread-4': { touch: [null], layers: true },
  'thread-5': { touch: [null], layers: true },
  'thread-inch': { touch: [null, null], layers: true },
  /** The thread between the wanting and the fear: pulled straight, then loose. */
  'thread-ends': { touch: [null, null], layers: true },
  /** Three stepping stones. You and Fear are on the bank, or move together from stone to stone. */
  'steps-bank': { touch: [null], layers: true },
  'steps-first': { touch: [null, null], layers: true },
  'steps-back': { touch: [null, null, null], layers: true },
  'steps-second': { touch: [null, null], layers: true },
  'steps-third': { touch: [null, null], layers: true },
  'steps-rest': { touch: [null], layers: true },
  /** The outline of a person: held tight, softer, at rest, and with a larger gold one round it. */
  'person-tight': { touch: [null, null], layers: true },
  'person-soften': { touch: [null, null], layers: true },
  'person-rest': { touch: [null, null, null, null], layers: true },
  'person-faint': { touch: [null], layers: true },
  'person-arrive': { touch: [null, null], layers: true },
  'person-gold': { touch: [null], layers: true },
} as const satisfies Record<string, Scene>;

export type RitualScene = keyof typeof RITUAL_SCENES;
export const isRitualScene = (v: unknown): v is RitualScene =>
  typeof v === 'string' && Object.hasOwn(RITUAL_SCENES, v);
export const sceneTouch = (scene: RitualScene, state: number): RitualTouch | null =>
  RITUAL_SCENES[scene].touch[state] ?? null;
export const sceneHasSoftButton = (scene: RitualScene): boolean =>
  'softButton' in RITUAL_SCENES[scene];
export const isLayeredScene = (scene: RitualScene): boolean => 'layers' in RITUAL_SCENES[scene];

/* ------------------------------------------------------------------- shapes */

const MIDDLE = PICTURE_WIDTH / 2;

export const RITUAL_LIGHT = '#F0D08A';

/** The mask's three parts, in the order they fade. */
export const MASK = {
  height: 300,
  left: MIDDLE - 130,
  stroke: 5,
  parts: [
    ['M75.75 189Q130 231 184.25 189'],
    [
      'M50.5 85Q84 63.5 113 82',
      'M209.5 85Q176 63.5 147 82',
      'M54 120Q83 87.5 114 123Q85 144.5 54 120Z',
      'M206 120Q177 87.5 146 123Q175 144.5 206 120Z',
    ],
    ['M15.5 40Q130 -2 244.5 40C256 175 205 262 130 294.5C55 262 4 175 15.5 40Z'],
  ],
} as const;
export const MASK_FADE_MS = 1500;

/** One foot; the other is its mirror image. */
export const FEET = {
  height: 200,
  left: MIDDLE - 130,
  width: 260,
  stroke: 4.6,
  sole: 'M65 49.5C88 49.5 102.5 69 102.5 90C102.5 103 97 112 97 126C97 138 97.5 148 97.5 160C97.5 178 86 188 68 188C50 188 39 171 39 150C39 143 40 138 40 130C40 114 32.5 101 32.5 83C32.5 62 45 49.5 65 49.5Z',
  toes: [
    { x: 92, y: 31, r: 11.7 },
    { x: 69.5, y: 24.5, r: 9 },
    { x: 50.5, y: 29.5, r: 8 },
    { x: 34.5, y: 39, r: 7 },
    { x: 22, y: 51.8, r: 6.4 },
  ],
} as const;
/** The light takes about as long as a breath in to fill the feet. */
export const FEET_FILL_MS = 4000;
/** A breath in, for someone who breathes a little faster than the light. */
export const FEET_ENOUGH_MS = 3000;

/** The open circle and the small light that comes to it. */
export const LIGHT = {
  height: 215,
  ring: { x: MIDDLE, y: 140, r: 65, stroke: 3.7 },
  light: { r: 16, glow: 32 },
  /** From the edge to the middle. */
  stops: [
    { x: -231, y: -104 },
    { x: -167, y: -73 },
    { x: -107, y: -39 },
    { x: 0, y: 0 },
  ],
  /** Where it rests when it will not go in. */
  near: { x: -107, y: 0 },
} as const;
export const LIGHT_MOVE_MS = 2500;

export const lightStop = (state: number, staysNear: boolean): { x: number; y: number } =>
  staysNear && state === LIGHT.stops.length - 1 ? LIGHT.near : LIGHT.stops[state]!;

/** Eleven gold lights with one empty space, and the cream light that is them. */
export const CIRCLE = {
  height: 230,
  x: MIDDLE,
  y: 115,
  r: 89.3,
  dot: 8,
  glow: 17.3,
  /** The empty space, to the right. */
  space: { x: MIDDLE + 89.3, r: 17.7 },
  self: { x: MIDDLE + 206.7, r: 12, ring: 24.5 },
  middle: 74,
  dots: Array.from({ length: 11 }, (_, i) => {
    const angle = ((i + 1) * Math.PI) / 6;
    return { x: MIDDLE + 89.3 * Math.cos(angle), y: 115 + 89.3 * Math.sin(angle) };
  }),
} as const;

/** Which light each choice lights, spread around the circle. */
const BELONG_DOTS = [5, 2, 8, 10, 0, 6];
export const belongDot = (option: number): number => BELONG_DOTS[option % BELONG_DOTS.length]!;

/** How much of the width a picture takes: smaller where there is more on the screen. */
export const sceneScale = (scene: RitualScene): number =>
  scene === 'circle-belong'
    ? 0.8
    : scene === 'circle-in'
      ? 0.64
      : isLayeredScene(scene)
        ? sceneBox(scene).size
        : 1;

export type CircleLight = 'dim' | 'on' | 'glow';
/** How the circle looks: each gold light, the middle, the empty space and where their light is. */
export function circleLook(
  scene: RitualScene,
  state: number,
  lit: readonly number[],
): {
  lights: CircleLight[];
  middle: number;
  space: boolean;
  inside: boolean;
  /** The ring round their light slowly brightens and fades: it can be touched. */
  inviting: boolean;
  /** Their light has a gold glow like the others, not a ring. */
  glowing: boolean;
} {
  const all = (light: CircleLight) => CIRCLE.dots.map(() => light);
  const base = { middle: 0, space: true, inside: false, inviting: false, glowing: false };
  const done = state === RITUAL_SCENES[scene].touch.length - 1;
  switch (scene) {
    case 'circle-trace':
      return {
        ...base,
        lights: done ? all('glow') : CIRCLE.dots.map((_, i) => (lit.includes(i) ? 'glow' : 'dim')),
        space: done,
      };
    case 'circle-outside':
      return { ...base, lights: all('on'), inviting: !done };
    case 'circle-belong':
      return { ...base, lights: CIRCLE.dots.map((_, i) => (lit.includes(i) ? 'glow' : 'dim')) };
    case 'circle-enter':
      return done
        ? { ...base, lights: all('glow'), middle: 0.2, space: false, inside: true }
        : { ...base, lights: all('on'), inviting: true };
    case 'circle-stay':
      return {
        lights: CIRCLE.dots.map((_, i) => (done || i < state * 4 ? 'glow' : 'on')),
        middle: [0.03, 0.08, 0.14, 0.2][state] ?? 0.2,
        space: false,
        inside: true,
        inviting: !done,
        glowing: false,
      };
    default:
      return {
        lights: all('on'),
        middle: 0.2,
        space: false,
        inside: true,
        inviting: false,
        glowing: true,
      };
  }
}

/** The card with their word, and how far it goes to reach the edge. */
export const WORD = { height: 190, width: 273, cardHeight: 137, edge: 217 } as const;
/** Smaller letters for a longer word, so it fits on the card. */
export const wordSize = (word: string): number =>
  word.length <= 11 ? 28 : word.length <= 17 ? 22 : 17;

/* ----------------------------------------------------------------- touching */

type Point = { x: number; y: number };
const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const isWord = (scene: RitualScene) => scene.startsWith('word');

/** The gold light under a finger, or -1. Forgiving: a finger is wider than a light. */
function dotAt(p: Point): number {
  const nearest = CIRCLE.dots.reduce((a, b) => (apart(b, p) < apart(a, p) ? b : a));
  return apart(nearest, p) < 34 ? CIRCLE.dots.indexOf(nearest) : -1;
}

/**
 * How far they have got with a picture between touches, as kept in the answers: the lights they have
 * lit ("0,4,5"), or where they left what they were sliding ("310,120").
 */
const numbers = (mark: string | undefined): number[] => (mark ? mark.split(',').map(Number) : []);
export const litDots = numbers;

/**
 * Where the moving part rests: the cream light in the picture, or how far the word is from the middle.
 */
export function restingAt(scene: RitualScene, state: number, mark: string | undefined): Point {
  const [x, y] = numbers(mark);
  if (isLayeredScene(scene)) {
    const from = sceneTrack(scene, state)?.from ?? { x: MIDDLE, y: sceneBox(scene).height / 2 };
    // The middle of the water, for ripples that nobody's finger started.
    const start = scene.startsWith('water') && scene !== 'water-drain' ? onWater(WATER) : from;
    return { x: x ?? start.x, y: y ?? start.y };
  }
  if (isWord(scene)) {
    return { x: sceneTouch(scene, state) === 'slide-back' ? (x ?? WORD.edge) : 0, y: 0 };
  }
  if (circleLook(scene, state, []).inside) return { x: CIRCLE.space.x, y: CIRCLE.y };
  return { x: x ?? CIRCLE.self.x, y: y ?? CIRCLE.y };
}

const WATER = { x: MIDDLE, y: 84 };
/** How warm they have made the water, from 0 to 1. */
export const warmthOf = (mark: string | undefined): number => numbers(mark)[2] ?? 0;

/** A finger on the picture. `null` from `touchStart` means it was not on anything that moves. */
export type Touching = {
  touch: RitualTouch;
  scene: RitualScene;
  /** Where the finger went down, and where what it is moving was then. */
  from: Point;
  rest: Point;
  /** Where what it is moving is now. */
  at: Point;
  since: number;
  mark: string | undefined;
  /** This part is finished without waiting for them to let go. */
  done: boolean;
  /** Which moment of the picture this is. */
  state: number;
  /** When and where the finger was last, and whether it is going faster than the words ask. */
  last: { at: Point; when: number; speed: number };
  fast: boolean;
};

export function touchStart(
  scene: RitualScene,
  state: number,
  mark: string | undefined,
  p: Point,
  now: number,
): Touching | null {
  const touch = sceneTouch(scene, state);
  if (!touch) return null;
  const rest = restingAt(scene, state, mark);
  const started = {
    touch,
    scene,
    state,
    from: p,
    rest,
    since: now,
    mark,
    done: false,
    fast: false,
  };
  const last = { at: p, when: now, speed: 0 };
  if (isLayeredScene(scene)) {
    const spot = tapSpot(scene, touch);
    const track = sceneTrack(scene, state);
    if (spot && apart(p, spot.at) > spot.r) return null;
    if (track && !track.anywhere && apart(p, rest) > (track.reach ?? 75)) return null;
    return { ...started, at: track ? rest : onWater(p), last };
  }
  if (touch !== 'hold' && touch !== 'trace') {
    const onIt = isWord(scene)
      ? Math.abs(p.x - MIDDLE - rest.x) < WORD.width / 2 + 20 &&
        Math.abs(p.y - WORD.height / 2) < WORD.cardHeight / 2 + 20
      : apart(p, rest) < 60;
    if (!onIt) return null;
  }
  return touchMove({ ...started, at: rest, last }, p, now);
}

export function touchMove(t: Touching, p: Point, now = Date.now()): Touching {
  if (t.done) return t;
  switch (t.touch) {
    case 'trace': {
      const dot = dotAt(p);
      const lit = numbers(t.mark);
      if (dot < 0 || lit.includes(dot)) return t;
      const next = [...lit, dot];
      return { ...t, mark: next.join(','), done: next.length === CIRCLE.dots.length };
    }
    case 'slide-in': {
      const x = Math.min(PICTURE_WIDTH - 24, Math.max(24, t.rest.x + p.x - t.from.x));
      const y = Math.min(CIRCLE.height - 24, Math.max(24, t.rest.y + p.y - t.from.y));
      // Close to the empty space, it settles in by itself.
      return { ...t, at: { x, y }, done: apart({ x, y }, { x: CIRCLE.space.x, y: CIRCLE.y }) < 44 };
    }
    case 'slide-away':
    case 'slide-back': {
      const x = Math.min(WORD.edge, Math.max(-WORD.edge, t.rest.x + p.x - t.from.x));
      // Coming back, it stops in the middle: a quick slide must not carry it past.
      const past = t.touch === 'slide-back' && x * t.rest.x < 0;
      return { ...t, at: { x: past ? 0 : x, y: 0 } };
    }
    case 'slide': {
      const track = sceneTrack(t.scene, t.state)!;
      const at = track.keep({ x: t.rest.x + p.x - t.from.x, y: t.rest.y + p.y - t.from.y });
      return { ...t, at, done: !track.onRelease && track.arrived(at) };
    }
    case 'stir': {
      const before = { warmth: warmthOf(t.mark), speed: t.last.speed, fast: t.fast };
      const { warmth, speed, fast } = stirred(before, apart(t.last.at, p), now - t.last.when);
      const at = onWater(p);
      const mark = [at.x, at.y, warmth].map((n) => +n.toFixed(3)).join(',');
      return { ...t, at, mark, fast, last: { at: p, when: now, speed }, done: warmth === 1 };
    }
    default:
      return t;
  }
}

/** What to keep when a picture moves on by itself: where the water was touched last. */
export const markWhenDone = (t: Touching): string | undefined =>
  t.touch === 'stir' ? t.mark : undefined;

/**
 * They let go. `done`: on to the next moment, keeping `mark` for it. Otherwise nothing is wrong: with
 * `stays`, what they were sliding waits where they left it; without, it goes gently back.
 */
export function touchEnd(
  t: Touching,
  stays: boolean,
  now: number,
): { done: boolean; mark: string | undefined } {
  switch (t.touch) {
    case 'tap':
      return {
        done: true,
        mark: t.scene.startsWith('water') ? `${t.at.x},${t.at.y}` : undefined,
      };
    case 'stir':
      return { done: false, mark: t.mark };
    case 'slide': {
      // Waits where they left it, unless it was going away and hardly moved.
      const track = sceneTrack(t.scene, t.state)!;
      const done = !!track.onRelease && track.arrived(t.at);
      return { done, mark: track.onRelease && !done ? undefined : `${t.at.x},${t.at.y}` };
    }
    case 'hold':
      return { done: now - t.since >= FEET_ENOUGH_MS, mark: undefined };
    case 'trace':
      return { done: t.done, mark: t.done ? undefined : t.mark };
    case 'slide-in':
      return { done: t.done, mark: t.done || !stays ? undefined : `${t.at.x},${t.at.y}` };
    case 'slide-away': {
      const away = Math.abs(t.at.x) >= WORD.edge * 0.6;
      return { done: away, mark: away ? String(Math.sign(t.at.x) * WORD.edge) : undefined };
    }
    case 'slide-back': {
      const back = Math.abs(t.at.x) <= WORD.edge * 0.33;
      return { done: back, mark: back ? undefined : stays ? String(t.at.x) : t.mark };
    }
  }
}
