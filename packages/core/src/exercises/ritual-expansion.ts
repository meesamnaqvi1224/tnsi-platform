/**
 * The pictures of the four Expansion rituals, traced from the screens in Caroline's "Rituals for App
 * Developer": the open door and the small item, the gold thread, the stepping stones, and the outline
 * of a person. Layers, like every picture in ./ritual-layers.
 */
import type { RitualScene } from './ritual-pictures';
import {
  between,
  BREATH_MS,
  CREAM,
  GOLD,
  layer,
  MIDDLE,
  oval,
  PALM,
  path,
  STONE,
  type Point,
  type RitualLayer,
  type RitualLook,
  type RitualShape,
  type RitualTrack,
} from './ritual-shapes';

type ExpansionScene = Extract<
  RitualScene,
  | `threshold-${string}`
  | `item-${string}`
  | `thread-${string}`
  | `steps-${string}`
  | `person-${string}`
>;
export const isExpansionScene = (scene: RitualScene): scene is ExpansionScene =>
  /^(threshold|item|thread|steps|person)-/.test(scene);

/** Light, thread and outlines change over about two and a half seconds; two for the steps. */
const SLOWLY = 2500;
const STEP_MS = 2000;
const CROSS_MS = 3000;

/* The small item: a stone, a ring or a key, in the order they are offered. */

const ITEM_GREY = '#3F4459';
const ITEM_GOLD = '#B08A3C';
const KEY = path(
  60,
  128,
  'M21 57.6A29 29 0 1 1 38 57.9V71H57V86H38V95H52V110H38V126H21ZM30 19A11 11 0 1 0 30 41A11 11 0 1 0 30 19Z',
);
const RING = path(
  84,
  84,
  'M42 4A38 38 0 1 1 42 80A38 38 0 1 1 42 4ZM42 16A26 26 0 1 0 42 68A26 26 0 1 0 42 16Z',
);
/** Each is drawn about as big as the others. */
const ITEMS: readonly { shape: RitualShape; scale: number }[] = [
  { shape: STONE, scale: 0.9 },
  { shape: RING, scale: 1.1 },
  { shape: KEY, scale: 1 },
];

/** The item they chose, or the stone when they have not. */
function item(look: RitualLook, at: Point, size: number, rest: Partial<RitualLayer> = {}) {
  const { shape, scale } = ITEMS[look.lit[0] ?? 0] ?? ITEMS[0]!;
  return layer('item', shape, at, {
    fill: ITEM_GOLD,
    stroke: CREAM,
    strokeWidth: 3.2 / scale,
    ...rest,
    scale: scale * size,
  });
}

function heldItem(scene: ExpansionScene, done: boolean, look: RitualLook): RitualLayer[] {
  const at = { x: MIDDLE, y: 90 };
  const glows = done || look.held;
  const ms = look.held ? BREATH_MS : undefined;
  return [
    layer('glow', oval(98, 86), at, {
      fill: GOLD,
      opacity: glows ? 0.27 : 0,
      scale: glows ? 1 : 0.6,
      ms,
    }),
    // Grey stays underneath, so the gold arrives over it.
    ...(scene === 'item-warm' ? [{ ...item(look, at, 1, { fill: ITEM_GREY }), key: 'grey' }] : []),
    item(look, at, 1, { opacity: scene === 'item-hold' || glows ? 1 : 0, ms }),
  ];
}

/* The door. Measured once, from the middle of the doorway at the ground, and drawn at four sizes. */

type Doorway = { x: number; ground: number; size: number; height: number };
const DOORWAYS = {
  'threshold-faint': { x: 292, ground: 217, size: 1, height: 250 },
  'threshold-between': { x: 286, ground: 165, size: 0.755, height: 195 },
  'threshold-warm': { x: 294, ground: 247, size: 1.13, height: 285 },
  'threshold-cross': { x: 294, ground: 247, size: 1.13, height: 285 },
  'threshold-bright': { x: 288.5, ground: 191, size: 0.896, height: 225 },
} satisfies Partial<Record<ExpansionScene, Doorway>>;
type DoorScene = keyof typeof DOORWAYS;
const isDoor = (scene: ExpansionScene): scene is DoorScene => scene in DOORWAYS;

/** How bright it is: the doorway, its middle, the glow round it, the wider glow, and the floor. */
type Brightness = readonly [way: number, middle: number, near: number, far: number, floor: number];
const FAINT: Brightness = [0.46, 0.12, 0.03, 0.02, 0.16];
const WARM: Brightness = [0.84, 0.47, 0.09, 0.065, 0.45];
const BRIGHT: Brightness = [0.98, 0.79, 0.12, 0.08, 0.59];
/** Soft, and a little brighter with each breath they stay for. */
const STAYING: readonly Brightness[] = [
  [0.52, 0.18, 0.045, 0.03, 0.22],
  [0.62, 0.27, 0.06, 0.04, 0.3],
  [0.73, 0.37, 0.075, 0.05, 0.38],
  [0.82, 0.46, 0.09, 0.065, 0.45],
];

/** Where the item waits, beside the door. */
const beside = ({ x, ground, size }: Doorway): Point => ({
  x: x - 177 * size,
  y: ground - 32.5 * size,
});

function doorway(d: Doorway, [way, middle, near, far, floor]: Brightness): RitualLayer[] {
  const { size } = d;
  const ms = SLOWLY;
  const at = (x: number, y: number): Point => ({ x: d.x + x * size, y: d.ground + y * size });
  const same = { scale: size, ms };
  const centre = at(0, -91.5);
  const edge = { stroke: ITEM_GOLD, strokeWidth: 4, scale: size };
  return [
    layer('far', oval(157, 118), centre, { fill: GOLD, opacity: far, ...same }),
    layer('near', oval(110, 107), centre, { fill: GOLD, opacity: near, ...same }),
    layer('floor', path(184, 26, 'M39 0H145L184 26H0Z'), at(0, 13), {
      fill: GOLD,
      opacity: floor,
      ...same,
    }),
    layer('ground', path(349, 0.1, 'M0 0H349'), at(-19.5, 0), {
      stroke: '#2C3C5E',
      strokeWidth: 3,
      scale: size,
    }),
    layer('way', path(106, 183, 'M0 0H106V183H0Z'), centre, {
      fill: '#C99F4B',
      opacity: way,
      ...same,
    }),
    // Lighter towards the middle.
    ...[1, 0.72, 0.44].map((part, i) =>
      layer(`middle-${i}`, oval(50 * part, 88 * part), centre, {
        fill: '#F8E8C4',
        opacity: 1 - Math.cbrt(1 - middle),
        ...same,
      }),
    ),
    layer('frame', path(106, 183, 'M0 183V0H106V183'), centre, edge),
    layer('leaf', path(55, 220, 'M0 0L55 16V199L0 220Z'), at(-80.5, -89), {
      fill: '#1D2C53',
      ...edge,
    }),
    layer('knob', oval(4.5), at(-97, -85), { fill: GOLD, scale: size }),
  ];
}

/** Through the door: the light fills the picture, with their item in the middle of it. */
const LIGHT_PANEL = path(
  513,
  269,
  'M30 0H483A30 30 0 0 1 513 30V239A30 30 0 0 1 483 269H30A30 30 0 0 1 0 239V30A30 30 0 0 1 30 0Z',
);

function threshold(scene: DoorScene, state: number, done: boolean, look: RitualLook) {
  const d = DOORWAYS[scene];
  const home = beside(d);
  const size = 0.43 * d.size;
  switch (scene) {
    case 'threshold-faint':
      return [...doorway(d, FAINT), item(look, home, size, { fill: ITEM_GREY })];
    case 'threshold-between':
      return [...doorway(d, STAYING[state]!), item(look, home, size)];
    case 'threshold-warm':
      return [...doorway(d, WARM), item(look, home, size)];
    case 'threshold-bright':
      return doorway(d, BRIGHT);
    case 'threshold-cross': {
      const through = done;
      const middle = { x: MIDDLE, y: d.height / 2 };
      const from = { x: d.x, y: d.ground - 91.5 * d.size };
      const fills = {
        at: through ? middle : from,
        scale: through ? 1 : 0.22,
        opacity: through ? 1 : 0,
        ms: CROSS_MS,
      };
      return [
        ...doorway(d, WARM),
        layer('panel', LIGHT_PANEL, fills.at, { fill: '#E8C87F', ...fills }),
        ...[1, 0.72, 0.44].map((part, i) =>
          layer(`panel-${i}`, oval(225 * part, 118 * part), fills.at, {
            fill: '#FFF1CC',
            ...fills,
            opacity: through ? 0.3 : 0,
          }),
        ),
        item(look, through ? middle : look.at, through ? 0.7 : size, {
          live: look.held,
          ms: CROSS_MS,
        }),
      ];
    }
  }
}

/* The gold thread. */

type Curve = readonly [Point, Point, Point, Point];
const p = (x: number, y: number): Point => ({ x, y });
/** The curl it starts as. */
const CURL =
  'M93.5 55C93.5 47 88 43.5 82 44C76 44.5 72.5 49.5 73 57C73.5 66 81 72 90 72C101 72 109 63 109 52C109 39 96 30 81 30C64 30 53.5 42 53.5 57C53.5 77 73 91.5 99 91.5C121 91.5 137 84 149 71';
/** The way it goes as it unwinds. */
const WAY: readonly Curve[] = [
  [p(149, 71), p(163, 54), p(178, 41), p(200, 41)],
  [p(200, 41), p(235, 41), p(262, 76.5), p(295, 76.5)],
  [p(295, 76.5), p(340, 76.5), p(352, 33), p(390, 33)],
  [p(390, 33), p(399, 33), p(406, 34.5), p(413, 38)],
];
/** How far along it is on each screen: whole curves, and a part of the next. */
const UNWOUND = {
  'thread-1': 0.2,
  'thread-2': 0.92,
  'thread-3': 1.4,
  'thread-4': 1.58,
  'thread-5': 1.84,
  'thread-inch': 2.36,
  'thread-ends': 0,
};

/** The part of a curve from `a` to `b`, each from 0 to 1. */
function part(curve: Curve, a: number, b: number): Curve {
  const mix = (m: Point, n: Point, t: number) => p(m.x + (n.x - m.x) * t, m.y + (n.y - m.y) * t);
  const split = ([c0, c1, c2, c3]: Curve, t: number): [Curve, Curve] => {
    const [d0, d1, d2] = [mix(c0, c1, t), mix(c1, c2, t), mix(c2, c3, t)];
    const [e0, e1] = [mix(d0, d1, t), mix(d1, d2, t)];
    const f = mix(e0, e1, t);
    return [
      [c0, d0, e0, f],
      [f, e1, d2, c3],
    ];
  };
  return split(split(curve, b)[0], b === 0 ? 0 : a / b)[1];
}

const round = (n: number) => +n.toFixed(2);
/** The thread from one place on its way to another, as a path. */
function along(from: number, to: number): string {
  let d = '';
  for (let i = Math.floor(from); i < to && i < WAY.length; i++) {
    const [a, b, c, e] = part(WAY[i]!, Math.max(0, from - i), Math.min(1, to - i));
    d += d ? '' : `M${round(a.x)} ${round(a.y)}`;
    d += `C${[b, c, e].map((q) => `${round(q.x)} ${round(q.y)}`).join(' ')}`;
  }
  return d;
}

const THREAD_BOX = { w: 543, h: 110 };
const threadPath = (d: string) => path(THREAD_BOX.w, THREAD_BOX.h, d);
const THREAD_LINE = { stroke: GOLD, strokeWidth: 5, round: true };
/** One inch forward, drawn a little at a time. */
const INCH = Array.from({ length: 10 }, (_, i) => {
  const step = (WAY.length - UNWOUND['thread-inch']) / 10;
  const from = UNWOUND['thread-inch'] + step * i;
  return threadPath(along(from, from + step));
});

function curl(scene: Exclude<keyof typeof UNWOUND, 'thread-ends'>, done: boolean): RitualLayer[] {
  const at = { x: MIDDLE, y: THREAD_BOX.h / 2 };
  const inched = scene === 'thread-inch' && done;
  const end = { x: 506, y: 48 };
  const ms = SLOWLY;
  return [
    layer('light-far', oval(35), end, { fill: GOLD, opacity: inched ? 0.2 : 0.16, ms }),
    layer('light-near', oval(21), end, { fill: GOLD, opacity: inched ? 0.34 : 0.24, ms }),
    layer('light', oval(10), end, { fill: '#F8E8C4', opacity: inched ? 1 : 0.75, ms }),
    layer(
      'thread',
      threadPath(CURL + along(0, UNWOUND[scene]).replace(/^M[^C]*/, '')),
      at,
      THREAD_LINE,
    ),
    ...(scene === 'thread-inch'
      ? INCH.map((shape, i) =>
          layer(`inch-${i}`, shape, at, {
            ...THREAD_LINE,
            opacity: inched ? 1 : 0,
            ms: SLOWLY / INCH.length,
            // Forward from where it is, and back the same way.
            delay: ((inched ? i : INCH.length - 1 - i) * SLOWLY) / INCH.length,
          }),
        )
      : []),
  ];
}

/** A name in a drawing. Room enough for its letters, in the text's own font. */
const name = (key: string, words: string, at: Point, size: number, rest: Partial<RitualLayer>) => {
  const w = 12 + 0.62 * size * words.length;
  const shape = { type: 'words' as const, w, h: 1.4 * size, lines: [words], size, plain: true };
  return layer(key, shape, at, rest);
};

function twoEnds(done: boolean): RitualLayer[] {
  const wanting = { x: 63, y: 71 };
  const fear = { x: 480, y: 71 };
  const line = { ...THREAD_LINE, ms: STEP_MS };
  const ring = { fill: PALM, stroke: CREAM, strokeWidth: 4.5 };
  const at = { x: MIDDLE, y: 90 };
  return [
    layer('straight', path(543, 180, 'M78 71H465'), at, { ...line, opacity: done ? 0 : 1 }),
    layer('loose', path(543, 180, 'M75 88C160 196 383 196 468 88'), at, {
      ...line,
      opacity: done ? 1 : 0,
    }),
    layer('wanting', oval(20.5), wanting, ring),
    layer('fear', oval(20.5), fear, ring),
    name('wanting-name', 'The wanting', { x: 84, y: 22 }, 22, { fill: CREAM }),
    name('fear-name', 'The fear', { x: 483, y: 22 }, 22, { fill: CREAM }),
  ];
}

/* The stepping stones. */

const STONES = [178, 318, 458] as const;
/** Where You and Fear are (0 is the bank) and how many stones are lit, at each moment. */
const STEPS = {
  'steps-bank': [[0, 0]],
  'steps-first': [
    [0, 0],
    [1, 1],
  ],
  'steps-back': [
    [1, 1],
    [0, 1],
    [1, 1],
  ],
  'steps-second': [
    [1, 1],
    [2, 2],
  ],
  'steps-third': [
    [2, 2],
    [3, 3],
  ],
  'steps-rest': [[0, 1]],
} as const satisfies Partial<Record<ExpansionScene, readonly (readonly [number, number])[]>>;
type StepScene = keyof typeof STEPS;
const isSteps = (scene: ExpansionScene): scene is StepScene => scene in STEPS;

function steps(scene: StepScene, state: number): RitualLayer[] {
  const [place, lit] = STEPS[scene][state] as readonly [number, number];
  // The same two, moved together by the same amount: neither is ever in front or left behind.
  const on = place === 0 ? null : STONES[place - 1]! - 18;
  const ms = STEP_MS;
  const at = (bank: Point, beside: number, y: number): Point =>
    on === null ? bank : { x: on + beside, y };
  return [
    layer(
      'bank',
      path(99, 41, 'M0 0C38 0 99 3 99 21C99 39 38 41 0 41Z'),
      { x: 49.5, y: 102.5 },
      {
        fill: '#2A3450',
      },
    ),
    layer(
      'water',
      path(543, 150, 'M231 68H268M374 68H411M110 138H204M406 138H506M253 142H370'),
      { x: MIDDLE, y: 75 },
      { stroke: '#2C3C5E', strokeWidth: 2, round: true },
    ),
    ...STONES.flatMap((x, i) => {
      const middle = { x, y: 100 };
      // Each lights up as they reach it.
      const shown = { opacity: i < lit ? 1 : 0, ms: 900, delay: i < lit ? 1100 : 0 };
      return [
        layer(`glow-${i}`, oval(67, 32), middle, {
          fill: GOLD,
          ...shown,
          opacity: 0.22 * shown.opacity,
        }),
        layer(`stone-${i}`, oval(53, 21), middle, {
          fill: '#1D2C53',
          stroke: '#6B7390',
          strokeWidth: 2,
        }),
        layer(`lit-${i}`, oval(53, 21), middle, {
          fill: GOLD,
          stroke: '#F8E8C4',
          strokeWidth: 2,
          ...shown,
        }),
      ];
    }),
    layer('you', oval(14), at({ x: 40, y: 56 }, 3, 57), { fill: '#F8E8C4', ms }),
    layer('fear', oval(11.5), at({ x: 75, y: 59 }, 38, 60), {
      fill: '#1D2C53',
      stroke: CREAM,
      strokeWidth: 3,
      ms,
    }),
    name('you-name', 'You', at({ x: 34, y: 18 }, -3, 19), 20, { fill: CREAM, ms }),
    name('fear-name', 'Fear', at({ x: 86, y: 18 }, 49, 19), 20, { fill: '#C9CCD3', ms }),
  ];
}

/* The outline of a person. */

const PERSON = { w: 260, h: 185 };
const person = (d: string) => path(PERSON.w, PERSON.h, d);
const TIGHT = person('M100 79H94C66 79 56 103 60 162M160 79H166C194 79 204 103 200 162M119 60H143');
const SOFT = person(
  'M115 90C117 110 117 122 108 125C72 137 32 146 28 180M145 90C143 110 143 122 152 125C188 137 228 146 232 180M119 63Q130 73 141 63',
);
/** The larger one, round the first. */
const AROUND = 'M25 200C30 148 76 132 124 112A64 64 0 1 1 236 112C284 132 330 148 335 200';

function outline(key: 'tight' | 'soft', top: number, rest: Partial<RitualLayer>): RitualLayer[] {
  const line = { stroke: CREAM, strokeWidth: 5, round: true, ms: SLOWLY, ...rest };
  const head = key === 'tight' ? oval(29.5, 36) : oval(31, 37);
  return [
    layer(
      `${key}-body`,
      key === 'tight' ? TIGHT : SOFT,
      { x: MIDDLE, y: top + PERSON.h / 2 },
      line,
    ),
    layer(`${key}-head`, head, { x: MIDDLE, y: top + 52 }, line),
  ];
}

function becoming(scene: ExpansionScene, done: boolean): RitualLayer[] {
  switch (scene) {
    case 'person-tight':
      return outline('tight', 0, {});
    case 'person-soften':
      return [
        ...outline('tight', 0, { opacity: done ? 0 : 1 }),
        ...outline('soft', 0, { opacity: done ? 1 : 0 }),
      ];
    case 'person-rest':
    case 'person-faint':
      return outline('soft', 0, { opacity: 0.74 });
    default: {
      const arrived = scene === 'person-gold' || done;
      const at = { x: MIDDLE, y: 102.5 };
      return [
        layer('around-fill', path(360, 205, `${AROUND}Z`), at, {
          fill: GOLD,
          opacity: arrived ? 0.17 : 0,
          ms: SLOWLY,
        }),
        layer('around', path(360, 205, AROUND), at, {
          stroke: GOLD,
          strokeWidth: 5,
          opacity: arrived ? 1 : 0,
          ms: SLOWLY,
        }),
        // The first outline stays: they are adding to who they are, not replacing it.
        ...outline('soft', 20, {}),
      ];
    }
  }
}

/* ---------------------------------------------------------------- together */

export function expansionBox(scene: ExpansionScene): { height: number; size: number } {
  if (isDoor(scene)) return { height: DOORWAYS[scene].height, size: 1 };
  if (isSteps(scene)) return { height: 150, size: 1 };
  switch (scene) {
    case 'item-warm':
    case 'item-hold':
      return { height: 180, size: 1 };
    case 'thread-ends':
      return { height: 180, size: 1 };
    case 'person-tight':
      return { height: 170, size: 1 };
    case 'person-soften':
    case 'person-rest':
    case 'person-faint':
      return { height: PERSON.h, size: 1 };
    case 'person-arrive':
      return { height: 205, size: 0.86 };
    case 'person-gold':
      return { height: 205, size: 0.92 };
    default:
      return { height: THREAD_BOX.h, size: 1 };
  }
}

export function expansionLayers(
  scene: ExpansionScene,
  state: number,
  done: boolean,
  look: RitualLook,
): RitualLayer[] {
  if (isDoor(scene)) return threshold(scene, state, done, look);
  if (isSteps(scene)) return steps(scene, state);
  if (scene === 'item-warm' || scene === 'item-hold') return heldItem(scene, done, look);
  if (scene === 'thread-ends') return twoEnds(done);
  if (scene in UNWOUND) return curl(scene as Exclude<keyof typeof UNWOUND, 'thread-ends'>, done);
  return becoming(scene, done);
}

/** The item, slid along the ground to the doorway. It waits wherever they leave it. */
export function expansionTrack(scene: ExpansionScene, state: number): RitualTrack | null {
  if (scene !== 'threshold-cross' || state !== 0) return null;
  const d = DOORWAYS[scene];
  const from = beside(d);
  return {
    from,
    keep: (at) => ({ x: between(at.x, from.x, d.x), y: from.y }),
    arrived: (at) => at.x >= d.x - 45 * d.size,
  };
}
