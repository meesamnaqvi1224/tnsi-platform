/**
 * The hands, the bowl of water, the stone and the paper, traced from the screens in Caroline's "Rituals for App
 * Developer". Each picture is a list of layers from back to front: a shape, where it is, how big and
 * how bright. The website and the app each have one small drawing of a layer that moves slowly to
 * whatever this says next, so a new picture needs no code of its own in either.
 */
import type { RitualScene, RitualTouch } from './ritual-pictures';

/** Every drawing is this wide: the width of the words on the screen. */
export const PICTURE_WIDTH = 543;
const MIDDLE = PICTURE_WIDTH / 2;

type Point = { x: number; y: number };
const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const between = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

const CREAM = '#F3EFE6';
const GOLD = '#D9B56A';
const PALE_GOLD = '#F0D08A';
const PALM = '#162447';

/** Drawn round its own middle, which is where `at` puts it. */
export type RitualShape =
  | { type: 'ellipse'; rx: number; ry: number }
  | { type: 'path'; w: number; h: number; d: string }
  /** Their own words, in the heading's italic letters. */
  | { type: 'words'; w: number; h: number; lines: string[]; size: number };

export type RitualLayer = {
  key: string;
  shape: RitualShape;
  at: Point;
  scale: number;
  opacity: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  /** Turned over, left to right. */
  mirror?: boolean;
  /** How long it takes to change, and how long it waits first. */
  ms?: number;
  delay?: number;
  /** Follows the finger exactly. */
  live?: boolean;
  /** Grows to this size and back, again and again. Still where movement is reduced. */
  loop?: { scale: number; growMs: number; settleMs: number };
  /** Fades where it is, rather than travelling to its new place. */
  jumps?: boolean;
};

/* ------------------------------------------------------------------- shapes */

const path = (w: number, h: number, d: string): RitualShape => ({ type: 'path', w, h, d });
const oval = (rx: number, ry: number = rx): RitualShape => ({ type: 'ellipse', rx, ry });

const HAND = path(
  200,
  268,
  'M74 268V260C73 236 69 224 62 206V187L21 145A11.8 11.8 0 0 1 39 130L63.6 155V139L49.8 50A12 12 0 0 1 73.4 45.5L86 121.6L84.2 26A12 12 0 0 1 108 26L112.2 121L118 38A12 12 0 0 1 142 38L138.4 126.5L153 69A12.2 12.2 0 0 1 176.4 76L159 140L157.6 148L154 206C149 226 146 236 146 268',
);
const PALM_LINES = path(
  200,
  268,
  'M77 162.5Q106 177 143.5 154.5M81 180.7C103.4 187 115 204 116 224',
);
const STONE = path(
  143,
  109.2,
  'M12.5 57.5C12.5 33 38 17.5 67.5 17.5C101 17.5 130.5 37 130.5 57.5C130.5 79 99 91.7 65 91.7C34 91.7 12.5 79 12.5 57.5Z',
);
/** The front of the bowl, from the rim down. The water goes behind it as it sinks. */
const BOWL_FRONT = path(502, 131, 'M0 0A251 130.7 0 0 0 502 0A251 79.3 0 0 1 0 0Z');

/* ----------------------------------------------------------------- pictures */

/** What the picture needs to know: the answers behind it and what a finger is doing. */
export type RitualLook = {
  /** Which options are chosen, by their place in the list. */
  lit: readonly number[];
  /** What is being moved, or where they touched. */
  at: Point;
  /** How warm the water is, for the picture where they warm it. */
  warmth: number;
  held: boolean;
  /** What they have written, for the paper. */
  word: string;
};

const layer = (
  key: string,
  shape: RitualShape,
  at: Point,
  rest: Partial<RitualLayer>,
): RitualLayer => ({ key, shape, at, scale: 1, opacity: 1, ...rest });

/** A light, with the soft glow round it. */
const light = (
  key: string,
  at: Point,
  r: number,
  glow: number,
  rest: Partial<RitualLayer> = {},
  colour = GOLD,
): RitualLayer[] => {
  const opacity = rest.opacity ?? 1;
  return [
    layer(`${key}-glow`, oval(glow), at, { fill: colour, ...rest, opacity: 0.36 * opacity }),
    layer(key, oval(r), at, { fill: colour, ...rest }),
  ];
};

/** How long a held picture takes to glow: about a breath in. */
const BREATH_MS = 4000;
const SPREAD_MS = 1600;
/** Three rings, one after another. */
const spreading = (
  key: string,
  rings: readonly (readonly [number, number, number])[],
  at: Point,
  shown: boolean,
  stroke: string,
  strokeWidth: number,
): RitualLayer[] =>
  rings.map(([rx, ry, opacity], i) =>
    layer(`${key}-${i}`, oval(rx, ry), at, {
      stroke,
      strokeWidth,
      opacity: shown ? opacity : 0,
      scale: shown ? 1 : 0.4,
      ms: shown ? SPREAD_MS : undefined,
      delay: shown ? i * 450 : 0,
      jumps: true,
    }),
  );

/* The bowl of water. */

const BOWL = { height: 220, y: 84, water: { rx: 238, ry: 69.8 } };
const WATER_RIPPLES = [
  [26, 8, 1],
  [55, 17, 0.7],
  [86, 26, 0.45],
] as const;
/** How gold the water is as each picture opens, then after each part. */
const WARMTH: Partial<Record<RitualScene, readonly number[]>> = {
  'water-first': [0, 0.2],
  'water-hold': [0.33, 0.5, 0.68, 0.86],
  'water-thanks': [0.77, 1],
  'water-drain': [1, 1],
  'water-breath': [0.33, 1],
};
const DRAIN_TO = 120;

/** A touch, kept where the ripples still fit on the water. */
export const onWater = (p: Point): Point => {
  const x = (p.x - MIDDLE) / 145;
  const y = (p.y - BOWL.y) / 40;
  const out = Math.max(1, Math.hypot(x, y));
  return { x: MIDDLE + (145 * x) / out, y: BOWL.y + (40 * y) / out };
};

function bowl(scene: RitualScene, state: number, done: boolean, look: RitualLook): RitualLayer[] {
  const levels = WARMTH[scene];
  const holding = look.held && scene === 'water-hold';
  const stirring = scene === 'water-warm';
  const warmth = levels ? levels[state + (holding ? 1 : 0)]! : done ? 0.7 : look.warmth;
  const drained = scene !== 'water-drain' ? 0 : done ? 1 : look.at.y / DRAIN_TO;
  const live = look.held && (stirring || scene === 'water-drain');
  const water = {
    at: { x: MIDDLE, y: BOWL.y + 62 * drained },
    scale: 1 - 0.75 * drained,
    ms: holding ? BREATH_MS : scene === 'water-drain' ? 2200 : SPREAD_MS,
    live,
  };
  const shape = oval(BOWL.water.rx, BOWL.water.ry);
  const fades = drained === 1 ? 0 : 1;
  const ripples = stirring
    ? done || look.held
    : holding || (done && scene !== 'water-hold' && scene !== 'water-drain');
  return [
    layer('water', shape, water.at, { fill: '#2F3A55', ...water, opacity: fades }),
    layer('warm-water', shape, water.at, { fill: '#B28331', ...water, opacity: fades * warmth }),
    ...spreading('ripple', WATER_RIPPLES, onWater(look.at), ripples, CREAM, 3).map((r) =>
      // While they stir, the ripples stay under the finger instead of spreading again.
      live ? { ...r, jumps: false, live: true } : r,
    ),
    layer(
      'front',
      BOWL_FRONT,
      { x: MIDDLE, y: BOWL.y + 65.5 },
      {
        fill: '#121C36',
        stroke: CREAM,
        strokeWidth: 4,
      },
    ),
    layer('rim', oval(251, 79.3), { x: MIDDLE, y: BOWL.y }, { stroke: CREAM, strokeWidth: 4 }),
  ];
}

/* Two open hands with a light between them. */

const HAND_SIZE = 0.762;
const TALL = 240;
const SHORT = 208;
const handsHeight = (scene: RitualScene) =>
  scene === 'hands-collect' || scene === 'hands-still' ? SHORT : TALL;
/** Between the hands, near the wrists. */
const HOME: Point = { x: MIDDLE, y: TALL - 59 };
const FAR: Point = { x: MIDDLE, y: TALL - 197 };
const LIFTED: Point = { x: MIDDLE, y: TALL - 151 };
/** Where the light for each choice sits. */
const COLLECTED = [
  [-20.5, 56],
  [0, 78],
  [20.5, 56],
  [-17, 95],
  [0, 34],
  [17, 95],
] as const;

function hands(scene: RitualScene, state: number, done: boolean, look: RitualLook): RitualLayer[] {
  const height = handsHeight(scene);
  const y = height - 2 - (268 * HAND_SIZE) / 2;
  const hand = (key: string, x: number, mirror: boolean): RitualLayer[] => {
    const same = { scale: HAND_SIZE, mirror };
    return [
      layer(key, HAND, { x, y }, { fill: PALM, stroke: CREAM, strokeWidth: 4.5, ...same }),
      layer(
        `${key}-lines`,
        PALM_LINES,
        { x, y },
        {
          stroke: GOLD,
          strokeWidth: 3,
          ...same,
          opacity: 0.8,
        },
      ),
    ];
  };
  const both = [...hand('left', MIDDLE - 84.6, false), ...hand('right', MIDDLE + 84.6, true)];
  const home = { x: MIDDLE, y: height - 59 };
  if (scene === 'hands-collect') {
    return [
      ...both,
      ...COLLECTED.flatMap(([x, up], i) =>
        light(`light-${i}`, { x: MIDDLE + x, y: height - 2 - up }, 10, 17, {
          opacity: look.lit.includes(i) ? 1 : 0,
        }),
      ),
    ];
  }
  const moves = scene === 'hands-away' || scene === 'hands-return';
  const away = moves && !done && (state === 1 || scene === 'hands-return' || look.held);
  // Fainter the further it is from the hands.
  const faint = away ? 1 - 0.55 * Math.min(1, apart(look.at, HOME) / 120) : 1;
  const glows = done && ['hands-tap', 'hands-away', 'hands-return', 'hands-give'].includes(scene);
  const filling = scene === 'hands-hold' && (done || look.held);
  const at = moves && !done ? look.at : home;
  const offered = scene === 'hands-offer' && look.lit.length > 0;
  const gives = scene === 'hands-give';
  return [
    layer(
      'warmth',
      oval(165, 70),
      { x: MIDDLE, y: height - 72 },
      {
        fill: GOLD,
        opacity: filling ? 0.3 : 0,
        scale: filling ? 1 : 0.6,
        ms: look.held ? BREATH_MS : undefined,
      },
    ),
    ...both,
    layer('big-glow', oval(52), home, { fill: GOLD, opacity: glows ? 0.24 : 0, ms: SPREAD_MS }),
    ...light('light', at, 18, 31, { opacity: faint, live: moves && look.held }),
    ...(gives || scene === 'hands-offer'
      ? light(
          'small-light',
          gives ? (done ? { x: MIDDLE, y: -24 } : look.at) : offered ? LIFTED : home,
          12.5,
          23.5,
          {
            opacity: gives ? (done ? 0 : 1) : offered ? 1 : 0,
            live: gives && look.held,
            ms: SPREAD_MS,
          },
          PALE_GOLD,
        )
      : []),
  ];
}

/* A stone, still water and ripples. */

const STONE_GOLD = '#9C7D44';
const STONE_GREY = '#3F4459';
const AWAY = { gold: 185, from: 359.5, to: 481, y: 60 };
const POOL = { height: 220, y: 168, from: 46, to: 147 };
const POOL_RIPPLES = [
  [92, 20, 1],
  [146, 31, 0.75],
  [203, 42, 0.55],
] as const;

const stone = (key: string, at: Point, fill: string, rest: Partial<RitualLayer> = {}) =>
  layer(key, STONE, at, { fill, stroke: CREAM, strokeWidth: 4.6, ...rest });

function stones(scene: RitualScene, done: boolean, look: RitualLook): RitualLayer[] {
  const middle = { x: MIDDLE, y: sceneBox(scene).height / 2 };
  switch (scene) {
    case 'stone-warm':
      return [
        stone('grey', middle, STONE_GREY),
        stone('stone', middle, STONE_GOLD, { opacity: look.lit.length > 0 ? 1 : 0 }),
      ];
    case 'stone-hold': {
      const glows = done || look.held;
      return [
        layer('glow', oval(111, 70), middle, {
          fill: GOLD,
          opacity: glows ? 0.3 : 0,
          scale: glows ? 1 : 0.6,
          ms: look.held ? BREATH_MS : undefined,
        }),
        stone('stone', middle, STONE_GOLD),
      ];
    }
    case 'stone-ripples':
      return [
        ...Array.from({ length: 6 }, (_, i) => {
          const shown = i < look.lit.length;
          return layer(`ripple-${i}`, oval(69 + 31 * i, 32 + 13 * i), middle, {
            stroke: GOLD,
            strokeWidth: 3.4,
            opacity: shown ? 1 - 0.13 * i : 0,
            scale: shown ? 1 : 0.7,
          });
        }),
        stone('stone', { x: MIDDLE, y: middle.y - 13 }, STONE_GOLD),
      ];
    case 'stone-away': {
      const gone = done ? 1 : (look.at.x - AWAY.from) / (AWAY.to - AWAY.from);
      return [
        stone('stone', { x: AWAY.gold, y: AWAY.y }, STONE_GOLD),
        stone(
          'grey',
          { x: AWAY.from + (AWAY.to - AWAY.from) * gone, y: AWAY.y + 20 * gone },
          STONE_GREY,
          {
            opacity: 1 - 0.55 * gone,
            live: look.held,
          },
        ),
      ];
    }
    case 'stone-water':
      return [
        layer(
          'pool',
          oval(238, 47.5),
          { x: MIDDLE, y: POOL.y },
          {
            fill: PALM,
            stroke: '#2C3C5E',
            strokeWidth: 2.4,
          },
        ),
        ...spreading('ripple', POOL_RIPPLES, { x: MIDDLE, y: POOL.y }, done, GOLD, 3.4),
        stone('stone', done ? { x: MIDDLE, y: POOL.to } : look.at, STONE_GOLD, { live: look.held }),
      ];
    default:
      return [stone('stone', middle, STONE_GOLD)];
  }
}

/* One hand, and the circle drawn on it. */

function drawnCircle(at: Point, r: number, width: number, dot: number): RitualLayer[] {
  return [
    layer('ring', oval(r), at, { stroke: GOLD, strokeWidth: width }),
    layer('ring-dot', oval(dot), { x: at.x, y: at.y - r }, { fill: GOLD }),
  ];
}

/* A piece of paper beside an open door. */

const DOOR = { left: 378, hinge: 416.5, right: 499, top: 26.5, floor: 189 };
const PAPER = { w: 173, h: 100, from: { x: 127, y: 109.5 }, to: { x: 457.5, y: 119 } };
const PAPER_SHEET = path(PAPER.w, PAPER.h, 'M0 0H145L173 28V100H0Z');
const PAPER_FOLD = path(PAPER.w, PAPER.h, 'M145 0V28H173');
/** About as many letters as fit across the paper. */
const PAPER_LINE = 15;

/** Two short lines for the paper, ending in "…" when they wrote more. All of it stays in the box. */
export function paperLines(text: string): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let used = 0;
  while (lines.length < 2 && used < words.length) {
    let line = words[used++]!;
    while (used < words.length && `${line} ${words[used]}`.length <= PAPER_LINE) {
      line += ` ${words[used++]}`;
    }
    const cut = line.length > PAPER_LINE || (lines.length === 1 && used < words.length);
    lines.push(
      cut
        ? `${[...line]
            .slice(0, PAPER_LINE - 1)
            .join('')
            .trimEnd()}…`
        : line,
    );
  }
  return lines;
}

function paperAndDoor(done: boolean, look: RitualLook): RitualLayer[] {
  const { left, hinge, right, top, floor } = DOOR;
  const edge = { stroke: GOLD, strokeWidth: 3.6 };
  const at = done ? PAPER.to : look.at;
  const paper = {
    scale: done ? 0.34 : 1,
    opacity: done ? 0.8 : 1,
    live: look.held,
    ms: SPREAD_MS,
  };
  return [
    layer(
      'floor',
      path(502, 0.1, 'M0 0H502'),
      { x: 275, y: floor },
      { stroke: '#2C3C5E', strokeWidth: 3 },
    ),
    layer(
      'opening',
      path(right - hinge, floor - top, `M0 0H${right - hinge}V${floor - top}H0Z`),
      { x: (hinge + right) / 2, y: (top + floor) / 2 },
      { fill: '#4A3519', ...edge },
    ),
    layer(
      'door',
      path(hinge - left, 195, 'M0 0L38.5 16.5V179L0 195Z'),
      { x: (left + hinge) / 2, y: 107.5 },
      { fill: '#1D2B5A', ...edge },
    ),
    layer('handle', oval(4), { x: left + 8, y: 112.5 }, { fill: GOLD }),
    layer('paper', PAPER_SHEET, at, { fill: '#F2EFEA', ...edge, strokeWidth: 3, ...paper }),
    layer('fold', PAPER_FOLD, at, { ...edge, strokeWidth: 3, ...paper }),
    layer(
      'words',
      { type: 'words', w: PAPER.w, h: PAPER.h, lines: paperLines(look.word), size: 26 },
      at,
      { fill: '#0F1C2E', ...paper },
    ),
  ];
}

/* Someone standing on the ground, with roots. */

const EARTH = { w: 364, h: 390 };
const earth = (d: string) => path(EARTH.w, EARTH.h, d);
const STANDING = earth(
  'M182 45.5L182 111M182 61.5C166 70 157 84 155 103M182 61.5C198 70 207 84 209 103M182 111L169.5 176L157.5 176M182 111L194.5 176L206.5 176',
);
const SOIL = earth('M0 179H364V370A18 18 0 0 1 346 388H18A18 18 0 0 1 0 370Z');
const GROUND = earth('M11 178.7H353');
/** Each breath out shows the next part. */
const ROOTS = [
  'M171 179C170 200 149 211 139 227M193 179C194 200 215 211 225 227M182 179L182 230',
  'M139 227C127 243 106 245 94 271M225 227C237 243 258 245 270 271M139 227C139 240 134 248 135 265M225 227C225 240 230 248 229 265M182 230C180 245 184 257 182.5 276',
  'M94 271C87 285 86 295 87.5 312M270 271C277 285 278 295 276.5 312M135 265C136 275 135 285 137 295C139 305 138 312 136 322M229 265C228 275 229 285 227 295C225 305 226 312 228 322M182.5 276C180.5 291 184 303 182 322',
].map(earth);
const EARTH_STONE = earth(
  'M78 373C69 345 87 325 120 322C147 309 217 309 244 322C277 325 295 345 286 373Z',
);

function standing(scene: RitualScene, state: number): RitualLayer[] {
  const at = { x: MIDDLE, y: EARTH.h / 2 };
  const grown = scene === 'earth-roots' ? state : scene === 'earth-stone' ? ROOTS.length : 0;
  return [
    layer('soil', SOIL, at, { fill: PALM }),
    ...ROOTS.map((shape, i) =>
      layer(`roots-${i}`, shape, at, {
        stroke: GOLD,
        strokeWidth: 3.4,
        opacity: i < grown ? 1 : 0,
        ms: SPREAD_MS,
      }),
    ),
    layer('ground', GROUND, at, { stroke: '#B08A3C', strokeWidth: 3.4 }),
    layer('body', STANDING, at, { stroke: CREAM, strokeWidth: 3 }),
    layer('head', oval(19.3), { x: MIDDLE, y: 26 }, { stroke: CREAM, strokeWidth: 3 }),
    ...(scene === 'earth-stone'
      ? [layer('stone', EARTH_STONE, at, { fill: '#0F1C2E', stroke: CREAM, strokeWidth: 3.2 })]
      : []),
  ];
}

/* Being held by the ground, and breathing. */

const DIP = path(367, 25, 'M0 0H85C125 0 130 25 183.5 25C237 25 242 0 282 0H367');
const DIP_2 = path(291, 21, 'M0 0H60C95 0 105 21 145.5 21C186 21 196 0 231 0H291');
const DIP_3 = path(202, 10, 'M0 0H40C65 0 75 10 101 10C127 10 137 0 162 0H202');

const held = (): RitualLayer[] => [
  layer('dip-3', DIP_3, { x: MIDDLE, y: 189 }, { stroke: GOLD, strokeWidth: 3.5, opacity: 0.35 }),
  layer('dip-2', DIP_2, { x: MIDDLE, y: 163.5 }, { stroke: GOLD, strokeWidth: 3.5, opacity: 0.5 }),
  layer('dip', DIP, { x: MIDDLE, y: 129.5 }, { stroke: GOLD, strokeWidth: 5 }),
  layer('circle', oval(67), { x: MIDDLE, y: 71 }, { stroke: CREAM, strokeWidth: 4.5 }),
];

const breathing = (): RitualLayer[] => [
  layer(
    'breath',
    oval(52),
    { x: MIDDLE, y: 100 },
    {
      fill: PALM,
      stroke: GOLD,
      strokeWidth: 2.4,
      loop: { scale: 1.75, growMs: 4000, settleMs: 6000 },
    },
  ),
];

/* Palms: pressed together, then open and warmer each time. */

const PRESSED = path(
  184,
  234,
  'M2.8 234C5 205 7 190 10.5 178C17 156 38 140 47 109L65 15A13.5 13.5 0 0 1 92 15V234M181.2 234C179 205 177 190 173.5 178C167 156 146 140 137 109L119 15A13.5 13.5 0 0 0 92 15',
);
const PRESSED_FILL = path(
  184,
  234,
  'M2.8 234C5 205 7 190 10.5 178C17 156 38 140 47 109L65 15A13.5 13.5 0 0 1 92 15A13.5 13.5 0 0 1 119 15L137 109C146 140 167 156 173.5 178C177 190 179 205 181.2 234Z',
);
const PRESSED_CURVES = path(
  184,
  234,
  'M74 121C60 133 56 160 67 175M110 121C124 133 128 160 117 175',
);
const ARROW = path(18, 40, 'M9 40V1M0 11L9 1L18 11');

function pressed(rubbing: boolean): RitualLayer[] {
  const scale = rubbing ? 0.64 : 1;
  const at = { x: MIDDLE, y: 3 + 117 * scale };
  const line = { stroke: CREAM, strokeWidth: 4.6, scale };
  const arrow = { stroke: GOLD, strokeWidth: 3.4 };
  return [
    layer('palms', PRESSED_FILL, at, { fill: PALM, scale }),
    layer('palms-edge', PRESSED, at, line),
    layer('palms-curves', PRESSED_CURVES, at, line),
    ...(rubbing
      ? [
          layer('up', ARROW, { x: MIDDLE - 67, y: 52 }, arrow),
          layer('down', path(18, 40, 'M9 0V39M0 29L9 39L18 29'), { x: MIDDLE + 67, y: 52 }, arrow),
        ]
      : []),
  ];
}

/** The colour of the hands, and of the lines on them, as they warm. */
const WARM_PALMS: Partial<Record<RitualScene, readonly [fill: string, lines: string]>> = {
  'palms-open': [PALM, GOLD],
  'palms-warm': ['#4D4943', GOLD],
  'palms-warmer': ['#806A3F', GOLD],
  'palms-gold': ['#B08A3C', '#0F1C2E'],
};
const PALMS_SIZE = 1.148;
const PALMS_HEIGHT = 312;

function openPalms(scene: RitualScene): RitualLayer[] {
  const [fill, lines] = WARM_PALMS[scene]!;
  return [-1, 1].flatMap((side) => {
    const at = { x: MIDDLE + 136 * side, y: PALMS_HEIGHT / 2 };
    const same = { scale: PALMS_SIZE, mirror: side === 1 };
    return [
      layer(`palm${side}`, HAND, at, { fill, stroke: CREAM, strokeWidth: 4.5, ...same }),
      layer(`lines${side}`, PALM_LINES, at, {
        stroke: lines,
        strokeWidth: 3,
        opacity: 0.8,
        ...same,
      }),
    ];
  });
}

/* A piece of fabric in the hand, and its scent. */

const CLOTH = path(168, 107, 'M0 17.4L148.4 0L168 89.2L17.8 107Z');
const CLOTH_FOLDS = path(168, 107, 'M74.4 8.4L93.4 98.4M8.9 62.4L159.1 44.4');
const SCENT = path(24, 118, 'M14 0C-4 20 2 30 12 42C24 56 20 66 10 78C0 90 2 102 12 118');

const fabric = (scent: boolean): RitualLayer[] => {
  const cloth = { x: 230.6, y: 217.1 };
  return [
    layer(
      'hand',
      HAND,
      { x: 220, y: 162 },
      { fill: PALM, stroke: CREAM, strokeWidth: 4, scale: 1.198 },
    ),
    layer('cloth', CLOTH, cloth, { fill: '#B08A3C', stroke: CREAM, strokeWidth: 4.6 }),
    layer('folds', CLOTH_FOLDS, cloth, { stroke: CREAM, strokeWidth: 3.4, opacity: 0.8 }),
    ...(scent
      ? [
          layer('scent-1', SCENT, { x: 366, y: 98 }, { stroke: GOLD, strokeWidth: 4 }),
          layer('scent-2', SCENT, { x: 402, y: 118 }, { stroke: GOLD, strokeWidth: 4 }),
        ]
      : []),
  ];
};

/* One soft puff out. */

const PUFF = path(
  321,
  166,
  'M2 44.6H122A18.6 18.6 0 1 0 103.5 26M2 75.8H196A25 25 0 1 0 171 51M2 107H250A27 27 0 1 1 223 134',
);
const puff = (): RitualLayer[] => {
  const left = MIDDLE - 160.5;
  const dot = (x: number, y: number, r: number) =>
    layer(`dot-${x}`, oval(r), { x: left + x, y }, { fill: GOLD });
  return [
    layer('puff', PUFF, { x: MIDDLE, y: 83 }, { stroke: CREAM, strokeWidth: 5.4 }),
    dot(273.6, 25, 4.5),
    dot(300, 53.5, 6.5),
    dot(315, 92, 4.5),
  ];
};

/* The door: closed, and open with the light behind it. */

function door(open: boolean): RitualLayer[] {
  const edge = { stroke: CREAM, strokeWidth: 5 };
  const floor = (x: number, w: number, y: number) =>
    layer('floor', path(w, 0.1, `M0 0H${w}`), { x, y }, { stroke: '#B08A3C', strokeWidth: 4.4 });
  if (!open) {
    return [
      layer(
        'door',
        path(134, 226, 'M0 226V0H134V226'),
        { x: 241, y: 116 },
        { fill: PALM, ...edge },
      ),
      layer('knob', oval(6.4), { x: 284, y: 124 }, { fill: GOLD }),
      floor(272, 238, 229),
    ];
  }
  return [
    layer(
      'opening',
      path(138.4, 238, 'M0 238V0H138.4V238Z'),
      { x: 238.8, y: 122 },
      { fill: '#B08A3C', opacity: 0.9 },
    ),
    floor(271.5, 251, 241),
    layer('frame', path(138.4, 238, 'M0 238V0H138.4V238'), { x: 238.8, y: 122 }, edge),
    layer(
      'leaf',
      path(62, 266, 'M0 0L62 28V266L0 238Z'),
      { x: 339, y: 136 },
      { fill: PALM, ...edge },
    ),
    layer('knob', oval(6.4), { x: 355.5, y: 149 }, { fill: GOLD }),
  ];
}

/* The mirror, and the heart for when the circle is complete. */

const HEART = path(
  40,
  36,
  'M20 35C8 26 1 19 1 11A9.8 9.8 0 0 1 20 7A9.8 9.8 0 0 1 39 11C39 19 32 26 20 35Z',
);
const arch = (w: number, h: number) =>
  path(w, h, `M0 ${h}V${w / 2}A${w / 2} ${w / 2} 0 0 1 ${w} ${w / 2}V${h}Z`);
const mirror = (): RitualLayer[] => [
  layer(
    'frame',
    arch(200, 266),
    { x: MIDDLE, y: 136 },
    { fill: PALM, stroke: GOLD, strokeWidth: 5 },
  ),
  layer(
    'glass',
    arch(170, 236),
    { x: MIDDLE, y: 136 },
    { stroke: CREAM, strokeWidth: 1.5, opacity: 0.3 },
  ),
  layer('head', oval(34), { x: MIDDLE, y: 113 }, { stroke: CREAM, strokeWidth: 4 }),
  layer(
    'shoulders',
    path(123, 76, 'M0 76V61.5A61.5 61.5 0 0 1 123 61.5V76'),
    { x: MIDDLE, y: 216 },
    { stroke: CREAM, strokeWidth: 4 },
  ),
  layer('heart', HEART, { x: MIDDLE, y: 210 }, { stroke: GOLD, strokeWidth: 3.6 }),
];
const heartInCircle = (): RitualLayer[] => {
  const at = { x: MIDDLE, y: 84 };
  return [
    layer('disc', oval(57), at, { fill: PALM }),
    layer('ring', oval(80), at, { stroke: GOLD, strokeWidth: 4.4 }),
    layer('heart', HEART, at, { stroke: GOLD, strokeWidth: 2.9, scale: 1.6 }),
  ];
};

/** How tall the picture is, and how much of the width it takes. */
export function sceneBox(scene: RitualScene): { height: number; size: number } {
  const box = (height: number, size = 1) => ({ height, size });
  switch (scene) {
    case 'hand':
    case 'hand-circle':
      return box(272);
    case 'ring':
      return box(170);
    case 'water-light':
      return box(196);
    case 'hands-still':
      return box(SHORT, 0.83);
    case 'stone-ripples':
      return box(210);
    case 'stone-warm':
    case 'stone-hold':
    case 'stone':
      return box(146);
    case 'stone-away':
      return box(140);
    case 'stone-water':
      return box(POOL.height);
    case 'paper-door':
      return box(210);
    case 'earth-roots':
      return box(EARTH.h);
    case 'earth-stand':
    case 'earth-stone':
      return box(EARTH.h, 0.86);
    case 'held':
      return box(200);
    case 'breath':
      return box(200);
    case 'palms-together':
      return box(240);
    case 'palms-rub':
      return box(156);
    case 'palms-warm':
      return box(PALMS_HEIGHT, 0.5);
    case 'palms-warmer':
      return box(PALMS_HEIGHT, 0.6);
    case 'palms-open':
    case 'palms-gold':
      return box(PALMS_HEIGHT);
    case 'fabric':
    case 'fabric-scent':
      return box(326);
    case 'puff':
      return box(168);
    case 'puff-small':
      return box(168, 0.5);
    case 'door-closed':
      return box(234, 0.85);
    case 'door-closed-small':
      return box(234, 0.55);
    case 'door-open':
      return box(274, 0.85);
    case 'mirror':
      return box(272);
    case 'heart':
      return box(168);
    default:
      return box(scene.startsWith('hands') ? handsHeight(scene) : BOWL.height);
  }
}

/** Everything in the picture just now, from back to front. */
export function pictureLayers(
  scene: RitualScene,
  state: number,
  done: boolean,
  look: RitualLook,
): RitualLayer[] {
  if (scene === 'hand' || scene === 'hand-circle') {
    // The circle, not the hand, is in the middle.
    const at = { x: MIDDLE - 12, y: 136 };
    return [
      layer('hand', HAND, at, { fill: PALM, stroke: CREAM, strokeWidth: 4.4 }),
      ...(scene === 'hand' ? [] : drawnCircle({ x: MIDDLE, y: 195 }, 26.3, 5.4, 7)),
    ];
  }
  if (scene === 'ring') return drawnCircle({ x: MIDDLE, y: 90 }, 70, 5.5, 11);
  if (scene === 'water-light') {
    const at = { x: MIDDLE, y: 98 };
    return [
      ...[92, 70, 48].map((r, i) =>
        layer(`glow-${r}`, oval(r), at, {
          fill: GOLD,
          opacity: state >= 3 - i ? 0.2 : 0,
          scale: state >= 3 - i ? 1 : 0.7,
          ms: SPREAD_MS,
        }),
      ),
      layer('light', oval(26), at, { fill: GOLD }),
    ];
  }
  if (scene === 'paper-door') return paperAndDoor(done, look);
  if (scene.startsWith('earth')) return standing(scene, state);
  if (scene === 'held') return held();
  if (scene === 'breath') return breathing();
  if (scene === 'palms-together' || scene === 'palms-rub') return pressed(scene === 'palms-rub');
  if (scene.startsWith('palms')) return openPalms(scene);
  if (scene.startsWith('fabric')) return fabric(scene === 'fabric-scent');
  if (scene.startsWith('puff')) return puff();
  if (scene === 'mirror') return mirror();
  if (scene === 'heart') return heartInCircle();
  if (scene.startsWith('door')) return door(scene === 'door-open');
  if (scene.startsWith('hands')) return hands(scene, state, done, look);
  if (scene.startsWith('stone')) return stones(scene, done, look);
  return bowl(scene, state, done, look);
}

/* ------------------------------------------------------------------ sliding */

/** How something is slid: where it starts, how far it can go, and when it has got there. */
export type RitualTrack = {
  from: Point;
  /** Where it can go. */
  keep: (p: Point) => Point;
  arrived: (p: Point) => boolean;
  /** Moves on only when they let go. Otherwise it settles by itself when it arrives. */
  onRelease?: boolean;
  /** They can slide from anywhere on the picture. */
  anywhere?: boolean;
  /** How near its middle a finger has to be, where that is not the usual. */
  reach?: number;
};

const inHands = (p: Point): Point => ({
  x: between(p.x, 34, PICTURE_WIDTH - 34),
  y: between(p.y, 34, TALL - 34),
});
const downTo = (from: number, to: number) => (p: Point) => ({
  x: MIDDLE,
  y: between(p.y, from, to),
});
const back: RitualTrack = {
  from: FAR,
  keep: inHands,
  arrived: (p) => apart(p, HOME) < 40,
};

/** Null: this picture is not slid. */
export function sceneTrack(scene: RitualScene, state: number): RitualTrack | null {
  switch (scene) {
    case 'water-drain':
      return {
        from: { x: MIDDLE, y: 0 },
        keep: downTo(0, DRAIN_TO),
        arrived: (p) => p.y >= DRAIN_TO - 6,
        anywhere: true,
      };
    case 'hands-away':
      return state === 0
        ? { from: HOME, keep: inHands, arrived: (p) => apart(p, HOME) > 90, onRelease: true }
        : state === 1
          ? back
          : null;
    case 'hands-return':
      return state === 0 ? back : null;
    case 'hands-give':
      return { from: LIFTED, keep: downTo(24, LIFTED.y), arrived: (p) => p.y <= 32 };
    case 'stone-away':
      return {
        from: { x: AWAY.from, y: AWAY.y },
        keep: (p) => ({ x: between(p.x, AWAY.from, AWAY.to), y: AWAY.y }),
        arrived: (p) => p.x >= AWAY.to - 10,
      };
    case 'stone-water':
      return {
        from: { x: MIDDLE, y: POOL.from },
        keep: downTo(POOL.from, POOL.to),
        arrived: (p) => p.y >= POOL.to - 12,
      };
    case 'paper-door': {
      const { from, to } = PAPER;
      return {
        from,
        keep: (p) => {
          const x = between(p.x, from.x, to.x);
          return { x, y: from.y + ((to.y - from.y) * (x - from.x)) / (to.x - from.x) };
        },
        // Most of the paper is over the doorway.
        arrived: (p) => p.x >= DOOR.hinge - 10,
        reach: 105,
      };
    }
    default:
      return null;
  }
}

/** What they touch when it is only part of the picture: the light between the hands. */
export function tapSpot(scene: RitualScene, touch: RitualTouch): { at: Point; r: number } | null {
  if (touch !== 'tap') return null;
  if (scene === 'hands-tap') return { at: HOME, r: 60 };
  if (scene === 'water-light') return { at: { x: MIDDLE, y: 98 }, r: 98 };
  return null;
}

/** About two slow journeys across the water, however fast the finger goes. */
const WARM_DISTANCE = 950;
/** In drawing units a millisecond: how fast still warms the water, and what is much too fast. */
const SLOW_ENOUGH = 0.45;
const TOO_FAST = 1.1;

export type RitualStir = { warmth: number; speed: number; fast: boolean };
/** The finger moved through the water, taking `ms`. */
export function stirred(before: RitualStir, far: number, ms: number): RitualStir {
  const warmth = Math.min(1, before.warmth + Math.min(far, SLOW_ENOUGH * ms) / WARM_DISTANCE);
  // Evened out, so the words do not change back and forth with every small movement.
  const speed = ms > 0 ? before.speed + (far / ms - before.speed) * 0.2 : before.speed;
  return { warmth, speed, fast: speed > (before.fast ? TOO_FAST / 2 : TOO_FAST) };
}
