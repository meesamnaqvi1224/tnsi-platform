/**
 * The permission slip a member writes and signs. The signature is only for them: it is a few points
 * along the line they drew, small enough for the phone's secure storage, and it never leaves the device.
 * It is not a legal signature, and nothing else in the app may use it.
 */

/** The signing space, in the units the points are kept in. */
export const SIGNING_PAD = { width: 300, height: 85, baseline: 67 } as const;
export const SLIP_COLORS = {
  paper: '#F2EFEA',
  ink: '#0F1C2E',
  name: '#74551A',
  box: '#FFFFFF',
  border: '#7C7A74',
  placeholder: '#63666D',
} as const;
export const SLIP_NAME_MAX = 60;

type Point = { x: number; y: number };

/** Two characters for each number, so a point is always four. Strokes are separated by a full stop. */
const pack = (n: number) => n.toString(36).padStart(2, '0');
const SIGNATURE = /^([0-9a-z]{4})+(\.([0-9a-z]{4})+)*$/;
const MOST_POINTS = 180;
/** Every stroke may be a dot, so there is a limit on those too. */
const MOST_STROKES = 60;
const MOST_LETTERS = MOST_POINTS * 4 + MOST_STROKES;
/** Points closer than this add nothing to the line. */
const APART = 3;

export const isSignature = (v: unknown): v is string =>
  typeof v === 'string' && v.length <= MOST_LETTERS && SIGNATURE.test(v);

const strokesOf = (signature: string): Point[][] =>
  signature
    ? signature.split('.').map((stroke) =>
        (stroke.match(/.{4}/g) ?? []).map((p) => ({
          x: parseInt(p.slice(0, 2), 36),
          y: parseInt(p.slice(2), 36),
        })),
      )
    : [];

const count = (strokes: Point[][]) => strokes.reduce((n, s) => n + s.length, 0);

/** Where a finger is on the space, kept inside it. */
export const signingPoint = (x: number, y: number): Point => ({
  x: Math.round(Math.min(SIGNING_PAD.width, Math.max(0, x))),
  y: Math.round(Math.min(SIGNING_PAD.height, Math.max(0, y))),
});

/** Whether the finger has moved far enough for another point. */
export const isApart = (a: Point | undefined, b: Point): boolean =>
  !a || Math.hypot(a.x - b.x, a.y - b.y) >= APART;

/** The signature with one more stroke. A long one keeps fewer points, never a missing piece. */
export function addStroke(signature: string, stroke: Point[]): string {
  if (stroke.length === 0) return signature;
  let strokes = [...strokesOf(signature), stroke];
  if (strokes.length > MOST_STROKES) return signature;
  while (count(strokes) > MOST_POINTS) {
    const thinner = strokes.map((s) => s.filter((_, i) => i % 2 === 0 || i === s.length - 1));
    if (count(thinner) === count(strokes)) break;
    strokes = thinner;
  }
  return strokes.map((s) => s.map((p) => pack(p.x) + pack(p.y)).join('')).join('.');
}

/** One stroke as a smooth line through its points. A tap is a dot. */
export function strokePath(points: Point[]): string {
  const first = points[0];
  if (!first) return '';
  const start = `M${first.x} ${first.y}`;
  if (points.length === 1) return `${start}l0.1 0`;
  const n = (v: number) => Math.round(v * 10) / 10;
  return points.slice(1).reduce((path, to, i) => {
    const from = points[i]!;
    const before = points[i - 1] ?? from;
    const after = points[i + 2] ?? to;
    const a = `${n(from.x + (to.x - before.x) / 6)} ${n(from.y + (to.y - before.y) / 6)}`;
    const b = `${n(to.x - (after.x - from.x) / 6)} ${n(to.y - (after.y - from.y) / 6)}`;
    return `${path}C${a} ${b} ${to.x} ${to.y}`;
  }, start);
}

export const signaturePath = (signature: string): string =>
  strokesOf(signature).map(strokePath).join('');

/* --------------------------------------------------- the slip in the answers */

type Answers = Record<string, string>;
export type Slip = { words: string; sign: string; name: string };

/** Where the answers keep the parts of a slip: the words under its own id, then these. */
export const slipKeys = (slipId: string) => ({
  words: slipId,
  sign: `${slipId}.sign`,
  name: `${slipId}.name`,
  /** The newest slip from an earlier visit. */
  last: `${slipId}.last`,
});

const isBlank = (s: Slip) => !s.words && !s.sign && !s.name;

export function slipIn(answers: Answers, slipId: string): Slip {
  const keys = slipKeys(slipId);
  return {
    words: answers[keys.words]?.trim() ?? '',
    sign: answers[keys.sign] ?? '',
    name: answers[keys.name]?.trim() ?? '',
  };
}

export function parseSlip(raw: unknown, wordsMax: number): Slip | null {
  if (raw === null || typeof raw !== 'object') return null;
  const { words, sign, name } = raw as Record<string, unknown>;
  const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const slip = {
    words: text(words, wordsMax),
    sign: isSignature(sign) ? sign : '',
    name: text(name, SLIP_NAME_MAX),
  };
  return isBlank(slip) ? null : slip;
}

/** The slip to show: this visit's, or on the look-back the newest one they signed before. */
export function slipToShow(answers: Answers, slipId: string, last: boolean): Slip {
  const now = slipIn(answers, slipId);
  if (!last || !isBlank(now)) return now;
  try {
    return parseSlip(JSON.parse(answers[slipKeys(slipId).last] ?? 'null'), Infinity) ?? now;
  } catch {
    return now;
  }
}

/** Takes away the signature and the typed name. What they wrote stays. */
export function clearSignature(answers: Answers, slipId: string): Answers {
  const keys = slipKeys(slipId);
  return { ...answers, [keys.sign]: '', [keys.name]: '' };
}

/** An empty slip. The newest one before it stays until this one is written or signed. */
export function newSlip(answers: Answers, slipId: string): Answers {
  const { words, sign, name } = slipKeys(slipId);
  const next = { ...answers };
  for (const key of [words, sign, name]) delete next[key];
  return next;
}

/**
 * The slip to keep after leaving the screen where they write it. One they never touched changes
 * nothing; one they emptied themselves is deleted.
 */
export function slipToKeep(answers: Answers, slipId: string, before: Slip | null): Slip | null {
  const slip = slipIn(answers, slipId);
  if (!isBlank(slip)) return slip;
  const { words, sign, name } = slipKeys(slipId);
  return [words, sign, name].some((key) => answers[key] !== undefined) ? null : before;
}
