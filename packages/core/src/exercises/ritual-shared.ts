/** Small helpers the ritual files share: reading untrusted content, and days on the phone's own clock. */

export type Raw = Record<string, unknown>;
export const record = (v: unknown): Raw | null =>
  v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : null;
export const str = (v: unknown, max = 300): string | null => {
  if (typeof v !== 'string') return null;
  const t = v.trim();
  return t.length > 0 && t.length <= max ? t : null;
};

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
export const isReminderTime = (v: unknown): v is string => typeof v === 'string' && TIME.test(v);
export const isDay = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

export const pad = (n: number) => String(n).padStart(2, '0');
export const localDay = (d: Date): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** That local time on the day `days` after `day`. Built from parts, so clock changes are handled. */
export function at(day: Date, days: number, time: string): Date {
  const [h, m] = time.split(':').map(Number) as [number, number];
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() + days, h, m, 0, 0);
}
export const dayFrom = (day: string): Date => {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d);
};
export const isWeekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;
/** Whole days from one local day to another. A clock change in between makes no difference. */
export const daysBetween = (from: string, to: string): number =>
  Math.round((dayFrom(to).getTime() - dayFrom(from).getTime()) / 864e5);

export type ReminderWords = { heading: string; title: string; body: string };
export function parseWords(v: Raw): ReminderWords | null {
  const heading = str(v.heading, 80);
  const title = str(v.title, 80);
  const body = str(v.body, 160);
  return heading && title && body ? { heading, title, body } : null;
}
