import type {
  ChangeRow,
  ChecklistRow,
  ContentRow,
  Device,
  FeatureRow,
  IssueRow,
  MembersSummary,
  ProgressData,
  Stage,
} from './types';

/**
 * Every calculation the dashboard shows, ported unchanged from the approved design file
 * (`tnsi-app-progress-dashboard.html`). Pure: it takes the data and "today" and returns what to
 * draw, so it can be tested against known numbers.
 */

export const STAGES: Stage[] = ['Planned', 'Being built', 'Built', 'Tested', 'Live'];
export const STAGE_WEIGHT: Record<Stage, number> = {
  Planned: 0,
  'Being built': 25,
  Built: 50,
  Tested: 75,
  Live: 100,
};
export const AREAS = [
  'Account & access',
  'Check-in & suggestions',
  'Practices',
  'Reflections',
  'Membership & payment',
  'Mobile app',
  'Website',
];
export const DEVICES: Device[] = ['Web', 'Android', 'iPhone'];
export const MUST_FIX = 'Must fix before launch';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAY_MS = 864e5;

/** Midnight UTC of a YYYY-MM-DD (or longer ISO) date, as a number. */
function day(iso: string): number {
  const [y = 0, m = 1, d = 1] = iso.slice(0, 10).split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}
const diff = (a: number, b: number) => Math.round((a - b) / DAY_MS);
/** "7 Dec" */
export function shortDate(iso: string): string {
  const d = new Date(day(iso));
  return `${d.getUTCDate()} ${MON[d.getUTCMonth()]}`;
}

/** Today's date (YYYY-MM-DD) in Europe/London, whatever the server's own time zone is. */
export function londonToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/London',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** "7 Dec 2026, 21:30" in Europe/London. */
export function syncedLabel(iso: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('day')} ${get('month')} ${get('year')}, ${get('hour')}:${get('minute')} UK`;
}

export type StatusName = 'On track' | 'At risk' | 'Blocked';

export interface TimelineItem {
  milestone: string;
  label: string;
  done: boolean;
  isLaunch: boolean;
  isNext: boolean;
  up: boolean;
  left: string;
}

export interface DashboardView {
  title: string;
  total: number;
  pct: number;
  ringDash: string;
  daysLeft: number;
  launchLine: string;
  status: StatusName;
  statusClass: 'st-ok' | 'st-risk' | 'st-block';
  why: string;
  count: Record<Stage, number>;
  features: FeatureRow[];
  featureGroups: { area: string; live: number; features: FeatureRow[] }[];
  matrix: { area: string; cells: ('bad' | 'ok' | 'na')[] }[];
  must: IssueRow[];
  canWait: number;
  content: (ContentRow & { hasTotal: boolean; widthPct: number })[];
  checklist: ChecklistRow[];
  checklistTitle: string;
  timeline: {
    items: TimelineItem[];
    pastWidth: string;
    todayLeft: string | null;
    nextLabel: string;
  };
  decisions: { q: string; age: number; cls: 'd1' | 'd2' | 'd3' }[];
  decisionsTitle: string;
  changes: { date: string; text: string }[];
  members: { live: boolean; eyebrow: string; summary: MembersSummary };
}

export function buildView(data: ProgressData, todayIso: string): DashboardView {
  const today = day(todayIso);
  const launch = day(data.launchDate);
  const daysLeft = diff(launch, today);

  const F = data.features.slice().sort((a, b) => a.o - b.o);
  const openIssues = data.issues.filter((i) => i.st !== 'Fixed');
  const must = openIssues.filter((i) => i.s === MUST_FIX);
  const waiting = data.decisions
    .filter((x) => x.st !== 'Decided')
    .map((x) => ({ ...x, age: diff(today, day(x.r)) }))
    .sort((a, b) => b.age - a.age);

  // Headline
  const pct = F.length ? Math.round(F.reduce((s, f) => s + STAGE_WEIGHT[f.s], 0) / F.length) : 0;
  const count = Object.fromEntries(STAGES.map((s) => [s, 0])) as Record<Stage, number>;
  F.forEach((f) => {
    count[f.s]++;
  });
  const critNotReady = F.filter((f) => f.c && STAGE_WEIGHT[f.s] < 75);
  const critPlanned = critNotReady.filter((f) => f.s === 'Planned');
  const oldDec = waiting.filter((x) => x.age >= 7);

  let status: StatusName = 'On track';
  let statusClass: DashboardView['statusClass'] = 'st-ok';
  if (daysLeft <= 3 && (must.length || critPlanned.length)) {
    status = 'Blocked';
    statusClass = 'st-block';
  } else if ((daysLeft <= 7 && critNotReady.length) || must.length || oldDec.length) {
    status = 'At risk';
    statusClass = 'st-risk';
  }
  const why: string[] = [];
  if (critNotReady.length) {
    why.push(
      `${critNotReady.length} launch-critical feature${critNotReady.length > 1 ? 's' : ''} not yet tested (${critNotReady
        .slice(0, 2)
        .map((f) => f.f)
        .join(', ')}${critNotReady.length > 2 ? '…' : ''}).`,
    );
  }
  if (must.length) why.push(`${must.length} must-fix problem${must.length > 1 ? 's' : ''} open.`);
  if (oldDec.length) {
    why.push(`${oldDec.length} decision${oldDec.length > 1 ? 's' : ''} waiting 7+ days.`);
  }
  if (!why.length) why.push('Everything launch-critical is tested or live.');

  const ld = new Date(launch);
  const title = `Road to launch: ${ld.getUTCDate()} ${MONTHS[ld.getUTCMonth()]} ${ld.getUTCFullYear()}`;
  const launchLine = `${DAYS[ld.getUTCDay()]} ${ld.getUTCDate()} ${MON[ld.getUTCMonth()]}`;
  const C = 2 * Math.PI * 42;
  const ringDash = `${((C * pct) / 100).toFixed(1)} ${C.toFixed(1)}`;

  // Feature tracker, grouped by area (areas in the design's order; unknown areas are not shown)
  const featureGroups = AREAS.map((area) => {
    const features = F.filter((f) => f.a === area);
    return { area, live: features.filter((f) => f.s === 'Live').length, features };
  }).filter((g) => g.features.length);

  // Testing matrix
  const matrix = AREAS.map((area) => {
    const fs = F.filter((f) => f.a === area);
    return {
      area,
      cells: DEVICES.map((d) => {
        const bad = must.some((i) => i.a === area && i.d.includes(d));
        const ok = fs.some((f) => f.t.includes(d));
        return bad ? ('bad' as const) : ok ? ('ok' as const) : ('na' as const);
      }),
    };
  });
  const canWait = openIssues.filter((i) => i.s !== MUST_FIX).length;

  // Content
  const content = data.content
    .slice()
    .sort((a, b) => a.o - b.o)
    .map((c) => {
      const hasTotal = c.t != null && c.t > 0;
      return {
        ...c,
        hasTotal,
        widthPct: hasTotal ? Math.min(100, (c.d / (c.t as number)) * 100) : 0,
      };
    });

  // Checklist: done first, then by order
  const checklist = data.checklist.slice().sort((a, b) => (a.d === b.d ? a.o - b.o : a.d ? -1 : 1));
  const checklistTitle = `${checklist.filter((c) => c.d).length} of ${checklist.length} done`;

  // Timeline
  const M = data.milestones.slice().sort((a, b) => day(a.d) - day(b.d));
  let timeline: DashboardView['timeline'] = {
    items: [],
    pastWidth: '0%',
    todayLeft: null,
    nextLabel: '',
  };
  const firstMilestone = M[0];
  const lastMilestone = M[M.length - 1];
  if (firstMilestone && lastMilestone) {
    const t0 = Math.min(day(firstMilestone.d), today);
    const t1 = Math.max(launch, day(lastMilestone.d));
    const span = Math.max(1, t1 - t0);
    const pos = (t: number) => `${(((t - t0) / span) * 100).toFixed(2)}%`;
    const next = M.find((m) => !m.x && day(m.d) >= today);
    timeline = {
      items: M.map((m, i) => ({
        milestone: m.m,
        label: `${shortDate(m.d)}${m.x ? ' ✓' : ''}`,
        done: m.x,
        isLaunch: day(m.d) === launch,
        isNext: next === m,
        up: i % 2 === 0,
        left: pos(day(m.d)),
      })),
      pastWidth: pos(Math.min(today, t1)),
      todayLeft: today <= t1 ? pos(today) : null,
      nextLabel: next ? `Next: ${next.m}, ${shortDate(next.d)}` : '',
    };
  }

  // Decisions
  const decisions = waiting.map((x) => ({
    q: x.q,
    age: x.age,
    cls: (x.age >= 7 ? 'd3' : x.age >= 3 ? 'd2' : 'd1') as 'd1' | 'd2' | 'd3',
  }));

  // Recent changes: newest six
  const changes = (data.changes as ChangeRow[])
    .slice()
    .sort((a, b) => day(b.d) - day(a.d))
    .slice(0, 6)
    .map((c) => ({ date: shortDate(c.d), text: c.c }));

  const afterLaunch = today >= launch;
  return {
    title,
    total: F.length,
    pct,
    ringDash,
    daysLeft,
    launchLine,
    status,
    statusClass,
    why: why.join(' '),
    count,
    features: F,
    featureGroups,
    matrix,
    must,
    canWait,
    content,
    checklist,
    checklistTitle,
    timeline,
    decisions,
    decisionsTitle: `${waiting.length} open`,
    changes,
    members: {
      live: afterLaunch,
      eyebrow: afterLaunch ? 'Members' : `After launch · from ${shortDate(data.launchDate)}`,
      summary: data.members ?? {},
    },
  };
}
