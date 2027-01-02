/**
 * What every layered drawing in the rituals is made of: a shape, where it is, how big and how bright.
 * The pictures themselves are in ./ritual-layers and ./ritual-expansion.
 */

/** Every drawing is this wide: the width of the words on the screen. */
export const PICTURE_WIDTH = 543;
export const MIDDLE = PICTURE_WIDTH / 2;

export type Point = { x: number; y: number };
export const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const between = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

export const CREAM = '#F3EFE6';
export const GOLD = '#D9B56A';
export const PALE_GOLD = '#F0D08A';
export const PALM = '#162447';

/** Drawn round its own middle, which is where `at` puts it. */
export type RitualShape =
  | { type: 'ellipse'; rx: number; ry: number }
  | { type: 'path'; w: number; h: number; d: string }
  /** Their own words, in the heading's italic letters; `plain`: a name in the drawing, in the text's. */
  | { type: 'words'; w: number; h: number; lines: string[]; size: number; plain?: boolean };

export type RitualLayer = {
  key: string;
  shape: RitualShape;
  at: Point;
  scale: number;
  opacity: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  /** Lines end and turn softly, like thread. */
  round?: boolean;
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

export const path = (w: number, h: number, d: string): RitualShape => ({ type: 'path', w, h, d });
export const oval = (rx: number, ry: number = rx): RitualShape => ({ type: 'ellipse', rx, ry });

export const STONE = path(
  143,
  109.2,
  'M12.5 57.5C12.5 33 38 17.5 67.5 17.5C101 17.5 130.5 37 130.5 57.5C130.5 79 99 91.7 65 91.7C34 91.7 12.5 79 12.5 57.5Z',
);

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

export const layer = (
  key: string,
  shape: RitualShape,
  at: Point,
  rest: Partial<RitualLayer>,
): RitualLayer => ({ key, shape, at, scale: 1, opacity: 1, ...rest });

/** A light, with the soft glow round it. */
export const light = (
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
export const BREATH_MS = 4000;
export const SPREAD_MS = 1600;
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
