/**
 * What the guidance engine serves: runs the app's real recommendation over the PUBLISHED practice
 * library in Sanity and prints a report of Today's Practice and its alternative for every check-in
 * answer, both "Help me grow" choices, and paid and free members (see `simulateGuidance` in
 * @tnsi/core for what is simulated and what the flags mean).
 *
 * Read-only: one Sanity query, nothing written anywhere, no member data. It reads the practices the
 * same way the Postgres sync does (published documents with status "published"), so it sees the
 * library the app recommends from. Credentials come from apps/web/.env.local and are never printed.
 *
 * Run it after publishing or retagging practices, or after changing the ranking rules:
 *   pnpm --filter @tnsi/cms guidance:report
 *   pnpm --filter @tnsi/cms guidance:report -- --out ../../guidance-report.md
 *
 * `--snapshot <file>` also writes the library it read (id, title, format, minutes, tags, free, PowerDrops or not) as
 * JSON. That is how the test fixture in @tnsi/core (`live-catalogue.json`), which every ranking change
 * is checked against, is refreshed:
 *   pnpm --filter @tnsi/cms guidance:report -- --snapshot ../core/src/practices/__fixtures__/live-catalogue.json
 *
 * Always exits 0 when the report was made: the flags are for review (content decisions for Caroline),
 * not failures.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  GUIDANCE_REVIEW_LIMITS,
  HET_CONDITIONS,
  describeScenario,
  simulateGuidance,
  type GuidanceFormat,
  type GuidanceReport,
  type SimPractice,
} from '@tnsi/core';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '../../..');

function envVar(name: string): string {
  const content = readFileSync(path.join(REPO_ROOT, 'apps/web/.env.local'), 'utf-8');
  const line = content.split('\n').find((l) => l.startsWith(`${name}=`));
  if (!line) throw new Error(`${name} not found in apps/web/.env.local`);
  return line
    .slice(name.length + 1)
    .trim()
    .replace(/^["']|["']$/g, '');
}

type SanityPractice = {
  _id: string;
  title: string;
  contentType: string;
  interactiveKey: string | null;
  durationSeconds: number | null;
  tags: string[] | null;
  freeAccess: boolean | null;
  librarySection: string | null;
  /** The linked exercise's `kind` ("reflection" for a reflection tool), for exercise practices. */
  exerciseKind: string | null;
};

const PUBLISHED_PRACTICES = `*[_type == "practice" && !(_id in path("drafts.**")) && status == "published"]{
  _id, title, contentType, interactiveKey, durationSeconds, tags, freeAccess, librarySection,
  "exerciseKind": *[_type == "guidedExercise" && !(_id in path("drafts.**"))
    && slug.current == string::split(^.interactiveKey, ":")[1]][0].kind
} | order(title asc)`;

async function fetchPractices(): Promise<SanityPractice[]> {
  const projectId = envVar('NEXT_PUBLIC_SANITY_PROJECT_ID');
  const dataset = envVar('NEXT_PUBLIC_SANITY_DATASET');
  const qs = new URLSearchParams({ query: PUBLISHED_PRACTICES });
  const res = await fetch(
    `https://${projectId}.api.sanity.io/v2024-10-01/data/query/${dataset}?${qs}`,
    {
      headers: { Authorization: `Bearer ${envVar('SANITY_API_READ_TOKEN')}` },
    },
  );
  const body = (await res.json()) as { result?: SanityPractice[] };
  if (!res.ok || !body.result) throw new Error(`Sanity query failed (HTTP ${res.status}).`);
  return body.result;
}

/** Audio, a reflection tool or guided exercise (by its exercise's own `kind`), or another interactive. */
function toSimPractice(p: SanityPractice): SimPractice {
  const isExercise = p.interactiveKey?.startsWith('exercise:') ?? false;
  const format: GuidanceFormat =
    p.contentType !== 'interactive'
      ? 'audio'
      : isExercise
        ? p.exerciseKind === 'reflection'
          ? 'reflection-tool'
          : 'guided-exercise'
        : 'interactive';
  return {
    id: p._id,
    title: p.title,
    format,
    minutes: Math.round((p.durationSeconds ?? 0) / 60),
    tags: p.tags ?? [],
    isFree: p.freeAccess ?? false,
    isPowerDrop: p.librarySection === 'powerdrops',
  };
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
const FORMAT_LABEL: Record<GuidanceFormat, string> = {
  'reflection-tool': 'reflection tool',
  'guided-exercise': 'guided exercise',
  audio: 'audio',
  interactive: 'interactive',
};

function toMarkdown(r: GuidanceReport, today: string): string {
  const L = GUIDANCE_REVIEW_LIMITS;
  const lines: string[] = [];
  lines.push(`# What the guidance engine serves (${today})`, '');
  lines.push(
    `${r.catalogueSize} published practices. ${r.members} simulated members, one check-in a day for ${r.days} days, doing Today's Practice each day.`,
    '',
  );

  lines.push('## To review', '');
  if (r.flags.length === 0) lines.push('Nothing to point out.', '');
  for (const f of r.flags) lines.push(`- **${describeScenario(f.scenario)}**: ${f.message}`);
  if (r.neverOffered.length > 0) {
    lines.push('', `Never offered to a paid member (${r.neverOffered.length}):`);
    for (const n of r.neverOffered)
      lines.push(`- ${n.title} (tags: ${n.tags.join(', ') || 'none'})`);
  }
  lines.push('');

  lines.push('## Every check-in', '');
  lines.push(
    `| Check-in | Practices to choose from | Different in ${r.days} days | Reflection tool | Audio ${L.longAudioMinutes}+ min | Alternative: reflection tool | Alternative: audio ${L.longAudioMinutes}+ min | Repeats | Most offered |`,
    '|---|---|---|---|---|---|---|---|---|',
  );
  for (const s of r.scenarios) {
    const top = s.topPrimaries[0];
    lines.push(
      `| ${describeScenario(s)} | ${s.poolSize} | ${s.distinctPrimaries} | ${pct(s.primaryReflectionToolShare)} | ${pct(s.primaryLongAudioShare)} | ${pct(s.alternativeReflectionToolShare)} | ${pct(s.alternativeLongAudioShare)} | ${pct(s.repeatShare)} | ${top ? `${top.title} (${pct(top.share)})` : 'none'} |`,
    );
  }
  lines.push('');

  lines.push('## What the library holds (by first condition tag)', '');
  const formats = Object.keys(FORMAT_LABEL) as GuidanceFormat[];
  lines.push(
    `| Condition | Total | Free | ${formats.map((f) => FORMAT_LABEL[f]).join(' | ')} |`,
    `|---|---|---|${formats.map(() => '---').join('|')}|`,
  );
  for (const c of [...HET_CONDITIONS, 'Untagged']) {
    const row = r.supply[c];
    if (!row) continue;
    lines.push(
      `| ${c} | ${row.total} | ${row.free} | ${formats.map((f) => row.byFormat[f] ?? 0).join(' | ')} |`,
    );
  }
  lines.push('');
  return lines.join('\n');
}

async function main() {
  const outIndex = process.argv.indexOf('--out');
  const outFile = outIndex > -1 ? process.argv[outIndex + 1] : undefined;
  const snapshotIndex = process.argv.indexOf('--snapshot');
  const snapshotFile = snapshotIndex > -1 ? process.argv[snapshotIndex + 1] : undefined;
  const catalogue = (await fetchPractices()).map(toSimPractice);
  if (snapshotFile) {
    writeFileSync(
      path.resolve(process.cwd(), snapshotFile),
      `${JSON.stringify(catalogue, null, 2)}\n`,
    );
    console.error(`Library snapshot written to ${snapshotFile} (${catalogue.length} practices).`);
  }
  const report = simulateGuidance(catalogue);
  const markdown = toMarkdown(report, new Date().toISOString().slice(0, 10));
  if (outFile) {
    writeFileSync(path.resolve(process.cwd(), outFile), markdown);
    console.log(`Report written to ${outFile} (${report.flags.length} things to review).`);
  } else {
    console.log(markdown);
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
