/**
 * Focused, idempotent importer for the guided exercises in `content/exercises/exercises-v1.json`.
 * Writes each exercise's content (`guidedExercise`) and the practice record that opens it
 * (`practice`, status DRAFT, so nothing is visible to members until it is published in Studio) to
 * Sanity through the Content Lake HTTP API, the same "Sanity is the editorial source of truth"
 * pipeline the other imports use. Never writes to Postgres: the practice reaches the database only
 * through the real webhook sync, and only once it is published.
 *
 * Re-running replaces the exercise content. It will NOT change a practice's status: an existing
 * practice document is left exactly as it is, so a published practice is never reset to draft.
 *
 * Usage:
 *   pnpm --filter @tnsi/cms exec tsx scripts/import-guided-exercises.ts --dry-run
 *   pnpm --filter @tnsi/cms exec tsx scripts/import-guided-exercises.ts --execute
 *   pnpm --filter @tnsi/cms exec tsx scripts/import-guided-exercises.ts --file reflection-tools-v1.json --dry-run
 *
 * Requires (read from apps/web/.env.local, never printed):
 *   NEXT_PUBLIC_SANITY_PROJECT_ID, NEXT_PUBLIC_SANITY_DATASET, SANITY_API_WRITE_TOKEN
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');
const EXECUTE = process.argv.includes('--execute');
// Which manifest to import. Defaults to the original exercises; pass --file reflection-tools-v1.json for the
// reflection tools. Re-importing a file replaces those exercises' content, so import only the file you mean.
const FILE_ARG = process.argv.indexOf('--file');
const MANIFEST_FILE = FILE_ARG > -1 ? process.argv[FILE_ARG + 1]! : 'exercises-v1.json';

type Json = Record<string, unknown>;
type Manifest = { exercises: Json[]; practices: Json[] };

function loadEnv(): Record<string, string> {
  const env: Record<string, string> = {};
  for (const line of readFileSync(path.join(REPO_ROOT, 'apps/web/.env.local'), 'utf8').split(
    '\n',
  )) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) env[m[1]!] = m[2]!.replace(/^["']|["']$/g, '');
  }
  return env;
}

const keyed = <T extends Json>(items: T[] | undefined, type: string, keyField = 'id') =>
  (items ?? []).map((item) => ({ _type: type, _key: String(item[keyField]), ...item }));

/** The schema's name for the entries of each list in a ritual (see `ritualField` in the schema). */
const RITUAL_LISTS: Record<string, string> = {
  outline: 'ritualOutlineRow',
  screens: 'ritualScreen',
  otherHeadings: 'ritualHeading',
  blocks: 'ritualBlock',
  counts: 'ritualCount',
  times: 'ritualTime',
  states: 'ritualPictureState',
  ways: 'ritualWay',
  'blocks.options': 'ritualOption',
  'daily.options': 'ritualDailyOption',
  'lookBack.options': 'ritualLookBackOption',
};

/** Sanity needs a `_key` and a `_type` on every object in a list, at any depth. */
function ritualValue(value: unknown, name = '', parent = ''): unknown {
  if (Array.isArray(value)) {
    const type = RITUAL_LISTS[`${parent}.${name}`] ?? RITUAL_LISTS[name];
    return value.map((item, i) =>
      item !== null && typeof item === 'object'
        ? {
            _key: String((item as Json).id ?? `item-${i + 1}`),
            _type: type,
            ...(ritualValue(item, name) as Json),
          }
        : item,
    );
  }
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, v]) => [key, ritualValue(v, key, name)]),
    );
  }
  return value;
}

function exerciseDoc(e: Json): Json {
  // A Self-Talk Script has its own fields instead of steps.
  if (e.kind === 'self-talk') {
    const script = e.selfTalk as Json;
    return {
      _id: `guidedExercise.${e.slug}`,
      _type: 'guidedExercise',
      slug: { _type: 'slug', current: e.slug },
      title: e.title,
      kind: e.kind,
      selfTalk: { ...script, phrases: keyed(script.phrases as Json[], 'selfTalkPhrase') },
    };
  }
  // So does a ritual: its screens, and the blocks on them.
  if (e.kind === 'ritual') {
    return {
      _id: `guidedExercise.${e.slug}`,
      _type: 'guidedExercise',
      slug: { _type: 'slug', current: e.slug },
      title: e.title,
      kind: e.kind,
      durationLabel: e.durationLabel,
      ritual: ritualValue(e.ritual),
    };
  }
  const steps = keyed(e.steps as Json[], 'exerciseStep').map((step) => ({
    ...step,
    ...(Array.isArray(step.options)
      ? { options: keyed(step.options as Json[], 'exerciseOption') }
      : {}),
  }));
  const summary = e.summary as Json | undefined;
  return {
    _id: `guidedExercise.${e.slug}`,
    _type: 'guidedExercise',
    slug: { _type: 'slug', current: e.slug },
    title: e.title,
    subtitle: e.subtitle,
    intro: e.intro,
    durationLabel: e.durationLabel,
    ...(e.kind ? { kind: e.kind } : {}),
    ...(e.contentNote !== undefined ? { contentNote: e.contentNote } : {}),
    ...(e.safePlace !== undefined ? { safePlace: e.safePlace } : {}),
    ...(e.whyThisWorks ? { whyThisWorks: e.whyThisWorks } : {}),
    steps,
    ...(summary
      ? {
          summary: {
            heading: summary.heading,
            intro: summary.intro,
            showAnswers: summary.showAnswers,
            compare: ((summary.compare as Json[]) ?? []).map((c) => ({
              _type: 'exerciseComparison',
              _key: String(c.beforeStepId),
              ...c,
            })),
          },
        }
      : {}),
    closing: e.closing,
  };
}

function practiceDoc(p: Json): Json {
  return {
    _id: `practice.exercise-${p.slug}`,
    _type: 'practice',
    title: p.title,
    description: p.description,
    contentType: 'interactive',
    interactiveKey: `exercise:${p.slug}`,
    ...(p.librarySection ? { librarySection: p.librarySection } : {}),
    tags: p.tags,
    durationSeconds: p.durationSeconds,
    difficulty: 1,
    // Free only where the manifest says so; everything else is for members.
    freeAccess: p.freeAccess === true,
    status: 'draft',
  };
}

async function main() {
  const manifest = JSON.parse(
    readFileSync(path.join(REPO_ROOT, 'content/exercises', MANIFEST_FILE), 'utf8'),
  ) as Manifest;
  const exercises = manifest.exercises.map(exerciseDoc);
  const practices = manifest.practices.map(practiceDoc);

  console.log(`${exercises.length} exercises, ${practices.length} draft practices`);
  if (!EXECUTE) {
    console.log('Dry run: nothing written. Re-run with --execute.');
    return;
  }

  const env = loadEnv();
  const project = env.NEXT_PUBLIC_SANITY_PROJECT_ID;
  const dataset = env.NEXT_PUBLIC_SANITY_DATASET;
  const token = env.SANITY_API_WRITE_TOKEN;
  if (!project || !dataset || !token) throw new Error('Sanity environment variables are missing.');

  const mutations = [
    ...exercises.map((doc) => ({ createOrReplace: doc })),
    // createIfNotExists: never resets the status of a practice that is already there.
    ...practices.map((doc) => ({ createIfNotExists: doc })),
  ];
  const res = await fetch(`https://${project}.api.sanity.io/v2024-01-01/data/mutate/${dataset}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ mutations }),
  });
  if (!res.ok) throw new Error(`Sanity write failed: ${res.status} ${await res.text()}`);
  console.log(`Wrote ${mutations.length} documents.`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
