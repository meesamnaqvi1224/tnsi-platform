import { Client } from '@notionhq/client';
import { NOTION_DATA_SOURCES, launchDateFromEnv } from './config';
import type {
  ChangeRow,
  ChecklistRow,
  ContentRow,
  DecisionRow,
  Device,
  FeatureRow,
  IssueRow,
  MilestoneRow,
  ProgressData,
  Stage,
} from './types';

/**
 * Reads the dashboard's seven tables from Notion (server only: the token never reaches the
 * browser) and maps each Notion row to the short-key shape the page uses.
 */

/** The little of a Notion page this file reads. */
export type NotionRow = { properties?: Record<string, unknown> };
type Prop = Record<string, unknown> | undefined;

const prop = (row: NotionRow, name: string): Prop =>
  (row.properties?.[name] as Prop | undefined) ?? undefined;
const richText = (value: unknown): string =>
  Array.isArray(value)
    ? value.map((part) => (part as { plain_text?: string }).plain_text ?? '').join('')
    : '';

const title = (row: NotionRow, name: string) => richText(prop(row, name)?.title).trim();
const text = (row: NotionRow, name: string) => richText(prop(row, name)?.rich_text).trim();
const num = (row: NotionRow, name: string): number | null => {
  const v = prop(row, name)?.number;
  return typeof v === 'number' ? v : null;
};
const check = (row: NotionRow, name: string) => prop(row, name)?.checkbox === true;
const select = (row: NotionRow, name: string): string | null =>
  ((prop(row, name)?.select as { name?: string } | null)?.name ?? null) || null;
const multi = (row: NotionRow, name: string): string[] => {
  const v = prop(row, name)?.multi_select;
  return Array.isArray(v) ? v.map((o) => (o as { name: string }).name) : [];
};
const date = (row: NotionRow, name: string): string | null => {
  const start = (prop(row, name)?.date as { start?: string } | null)?.start;
  return start ? start.slice(0, 10) : null;
};

const STAGE_NAMES: Stage[] = ['Planned', 'Being built', 'Built', 'Tested', 'Live'];
const DEVICE_NAMES: Device[] = ['Web', 'Android', 'iPhone'];
const asStage = (v: string | null): Stage =>
  STAGE_NAMES.includes(v as Stage) ? (v as Stage) : 'Planned';
const asDevices = (v: string[]): Device[] =>
  v.filter((d): d is Device => DEVICE_NAMES.includes(d as Device));

/** A row with no Order keeps its place after the numbered ones. */
const orderOf = (row: NotionRow, index: number) => num(row, 'Order') ?? 1000 + index;

export function mapFeatures(rows: NotionRow[]): FeatureRow[] {
  return rows
    .map((row, index) => ({
      o: orderOf(row, index),
      f: title(row, 'Feature'),
      a: select(row, 'Area') ?? '',
      s: asStage(select(row, 'Stage')),
      t: asDevices(multi(row, 'Tested on')),
      r: select(row, 'Test result') ?? 'Not yet tested',
      c: check(row, 'Launch critical'),
      n: text(row, 'Note'),
    }))
    .filter((f) => f.f);
}

export function mapChecklist(rows: NotionRow[]): ChecklistRow[] {
  return rows
    .map((row, index) => ({
      o: orderOf(row, index),
      i: title(row, 'Item'),
      d: check(row, 'Done'),
      w: select(row, 'Owner') ?? '',
    }))
    .filter((c) => c.i);
}

export function mapMilestones(rows: NotionRow[]): MilestoneRow[] {
  const out: MilestoneRow[] = [];
  for (const row of rows) {
    const m = title(row, 'Milestone');
    const d = date(row, 'Date');
    if (m && d) out.push({ m, d, x: check(row, 'Done') });
  }
  return out;
}

export function mapChanges(rows: NotionRow[]): ChangeRow[] {
  const out: ChangeRow[] = [];
  for (const row of rows) {
    const c = title(row, 'Change');
    const d = date(row, 'Date');
    if (c && d) out.push({ c, d });
  }
  return out;
}

export function mapDecisions(rows: NotionRow[]): DecisionRow[] {
  const out: DecisionRow[] = [];
  for (const row of rows) {
    const q = title(row, 'Decision');
    const r = date(row, 'Raised');
    if (q && r) out.push({ q, r, st: select(row, 'Status') ?? 'Waiting' });
  }
  return out;
}

export function mapIssues(rows: NotionRow[]): IssueRow[] {
  return rows
    .map((row) => ({
      i: title(row, 'Issue'),
      s: select(row, 'Severity') ?? 'Can wait',
      a: select(row, 'Area') ?? '',
      d: asDevices(multi(row, 'Device')),
      st: select(row, 'Status') ?? 'Open',
    }))
    .filter((i) => i.i);
}

export function mapContent(rows: NotionRow[]): ContentRow[] {
  return rows
    .map((row, index) => ({
      o: orderOf(row, index),
      c: title(row, 'Content'),
      d: num(row, 'Done') ?? 0,
      t: num(row, 'Total'),
      n: text(row, 'Note'),
    }))
    .filter((c) => c.c);
}

/** Every row of one Notion data source, following pagination. */
async function readAll(notion: Client, dataSourceId: string): Promise<NotionRow[]> {
  const rows: NotionRow[] = [];
  let cursor: string | undefined;
  do {
    const page = await notion.dataSources.query({
      data_source_id: dataSourceId,
      start_cursor: cursor,
      page_size: 100,
    });
    for (const result of page.results) {
      if (result.object === 'page') rows.push(result as unknown as NotionRow);
    }
    cursor = page.has_more ? (page.next_cursor ?? undefined) : undefined;
  } while (cursor);
  return rows;
}

/** Reads all seven tables. Throws if the token is missing or Notion cannot be reached. */
export async function fetchProgressData(): Promise<ProgressData> {
  const token = process.env.NOTION_TOKEN;
  if (!token) throw new Error('NOTION_TOKEN is not set');
  const notion = new Client({ auth: token });

  const [features, checklist, milestones, changes, decisions, issues, content] = await Promise.all([
    readAll(notion, NOTION_DATA_SOURCES.features),
    readAll(notion, NOTION_DATA_SOURCES.checklist),
    readAll(notion, NOTION_DATA_SOURCES.milestones),
    readAll(notion, NOTION_DATA_SOURCES.changes),
    readAll(notion, NOTION_DATA_SOURCES.decisions),
    readAll(notion, NOTION_DATA_SOURCES.issues),
    readAll(notion, NOTION_DATA_SOURCES.content),
  ]);

  return {
    syncedAt: new Date().toISOString(),
    launchDate: launchDateFromEnv(),
    features: mapFeatures(features),
    checklist: mapChecklist(checklist),
    milestones: mapMilestones(milestones),
    changes: mapChanges(changes),
    decisions: mapDecisions(decisions),
    issues: mapIssues(issues),
    content: mapContent(content),
  };
}
