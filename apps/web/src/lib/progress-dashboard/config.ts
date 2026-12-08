/**
 * Where the dashboard's data lives in Notion: the data sources inside the page "TNSI — App
 * Progress Dashboard (data)". These identifiers are not secrets (they only work with the
 * dashboard's own integration token, which is the `NOTION_TOKEN` environment variable), so they
 * sit here and can each be overridden by an environment variable if a table is ever recreated.
 */
export const NOTION_DATA_SOURCES = {
  features: process.env.NOTION_DS_FEATURES ?? '42f8aab1-53be-8188-bd18-000b408111a1',
  checklist: process.env.NOTION_DS_CHECKLIST ?? '42f8aab1-53be-8131-9467-000b3a843b15',
  milestones: process.env.NOTION_DS_MILESTONES ?? '42f8aab1-53be-813c-ae6c-000ba731a508',
  changes: process.env.NOTION_DS_CHANGES ?? '42f8aab1-53be-8196-96ce-000b83a2f4dc',
  decisions: process.env.NOTION_DS_DECISIONS ?? '42f8aab1-53be-8114-9cc8-000b07c96873',
  issues: process.env.NOTION_DS_ISSUES ?? '42f8aab1-53be-819d-8a89-000b8a9b081b',
  content: process.env.NOTION_DS_CONTENT ?? '42f8aab1-53be-816d-8301-000b411d1448',
} as const;

/** How long a read from Notion is reused, in seconds (15 minutes). */
export const PROGRESS_REVALIDATE_SECONDS = 900;

const DEFAULT_LAUNCH_DATE = '2026-12-15';

/** The launch date (YYYY-MM-DD) from `LAUNCH_DATE`, falling back to the planned date if unset or malformed. */
export function launchDateFromEnv(value: string | undefined = process.env.LAUNCH_DATE): string {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value.trim()) ? value.trim() : DEFAULT_LAUNCH_DATE;
}
