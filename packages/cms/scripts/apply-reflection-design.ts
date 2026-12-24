/**
 * Sets the `screensDesign` field (Caroline's screen-by-screen design) on ONE existing reflection tool,
 * from `scripts/reflection-designs/<slug>.json`. Touches only that field: the tool's steps, title and
 * practice record are left exactly as they are, and nothing is created. The live website and older app
 * builds do not read the field, so writing it changes nothing they show.
 *
 * Before writing, the design is checked with the same parser the app uses (`parseReflectionDesign`), so
 * a design the app would reject is never written. The tool's current document is saved to
 * `scripts/reflection-designs/backups/` first, as the way back.
 *
 * Usage:
 *   pnpm --filter @tnsi/cms exec tsx scripts/apply-reflection-design.ts orient-notice-name             # dry run
 *   pnpm --filter @tnsi/cms exec tsx scripts/apply-reflection-design.ts orient-notice-name --execute
 *
 * Reads credentials from apps/web/.env.local (never printed).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { droppedText, parseReflectionDesign } from '@tnsi/core';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '../../..');
const EXECUTE = process.argv.includes('--execute');
const SLUG = process.argv.slice(2).find((a) => !a.startsWith('--'));
if (!SLUG || !/^[a-z0-9-]+$/.test(SLUG))
  throw new Error('Pass the tool slug, e.g. orient-notice-name.');

type Json = Record<string, unknown>;

function envVar(name: string): string {
  const content = readFileSync(path.join(REPO_ROOT, 'apps/web/.env.local'), 'utf-8');
  const line = content.split('\n').find((l) => l.startsWith(`${name}=`));
  if (!line) throw new Error(`${name} not found in apps/web/.env.local`);
  return line
    .slice(name.length + 1)
    .trim()
    .replace(/^["']|["']$/g, '');
}

const PROJECT_ID = envVar('NEXT_PUBLIC_SANITY_PROJECT_ID');
const DATASET = envVar('NEXT_PUBLIC_SANITY_DATASET');
if (PROJECT_ID !== 'hookrbdv' || DATASET !== 'production') {
  throw new Error(`Refusing to run against ${PROJECT_ID}/${DATASET}.`);
}
const BASE = `https://${PROJECT_ID}.api.sanity.io/v2024-10-01/data`;

/** Sanity needs a `_type` and a unique `_key` on every object in an array. */
function keyBlocks(blocks: Json[] | undefined): Json[] {
  return (blocks ?? []).map((b, i) => ({
    ...b,
    _key: `${String(b.id ?? b._type)}-${i}`,
    ...(Array.isArray(b.options)
      ? {
          options: (b.options as Json[]).map((o) => ({
            _type: 'reflectionOption',
            _key: String(o.id),
            ...o,
          })),
        }
      : {}),
    ...(Array.isArray(b.boxes)
      ? {
          boxes: (b.boxes as Json[]).map((x, i) => ({
            _type: 'reflectionBox',
            _key: `box-${i}`,
            ...x,
            groups: (x.groups as Json[]).map((g) => ({
              _type: 'reflectionBoxGroup',
              _key: String(g.from),
              ...g,
            })),
          })),
        }
      : {}),
    ...(Array.isArray(b.groups)
      ? {
          groups: (b.groups as Json[]).map((g) => ({
            _type: 'reflectionSortGroup',
            _key: String(g.id),
            ...g,
          })),
        }
      : {}),
  }));
}

function toSanity(design: Json): Json {
  const quick = design.quick as Json | undefined;
  const card = design.card as Json;
  const followUp = design.followUp as Json | undefined;
  return {
    _type: 'object',
    ...design,
    screens: (design.screens as Json[]).map((s) => ({
      _type: 'reflectionScreen',
      _key: String(s.id),
      ...s,
      blocks: keyBlocks(s.blocks as Json[]),
    })),
    ...(quick ? { quick: { ...quick, blocks: keyBlocks(quick.blocks as Json[]) } } : {}),
    card: {
      ...card,
      rows: ((card.rows as Json[]) ?? []).map((r, i) => ({
        _type: 'reflectionCardRow',
        _key: `row-${i}`,
        ...r,
      })),
    },
    ...(followUp
      ? { followUp: { ...followUp, blocks: keyBlocks(followUp.blocks as Json[]) } }
      : {}),
  };
}

async function query<T>(groq: string, params: Json = {}): Promise<T> {
  const qs = new URLSearchParams({ query: groq });
  for (const [k, v] of Object.entries(params)) qs.set(`$${k}`, JSON.stringify(v));
  const res = await fetch(`${BASE}/query/${DATASET}?${qs}`, {
    headers: { Authorization: `Bearer ${envVar('SANITY_API_READ_TOKEN')}` },
  });
  const body = (await res.json()) as { result?: T };
  if (!res.ok || body.result === undefined)
    throw new Error(`Query failed: ${JSON.stringify(body)}`);
  return body.result;
}

async function main() {
  const file = JSON.parse(
    readFileSync(path.join(HERE, 'reflection-designs', `${SLUG}.json`), 'utf-8'),
  ) as { slug: string; design: Json };
  if (file.slug !== SLUG) throw new Error(`File slug "${file.slug}" does not match "${SLUG}".`);

  const value = toSanity(file.design);
  // Checked as the app will read it back (Sanity block names, keys and all).
  const parsed = parseReflectionDesign(value);
  if (!parsed) {
    throw new Error(
      'The app would reject this design, so nothing was written. Fix the file first.',
    );
  }
  const dropped = droppedText(value, parsed);
  if (dropped.length > 0) {
    throw new Error(`Nothing was written. The app would leave out:\n- ${dropped.join('\n- ')}`);
  }

  const docs = await query<Json[]>(
    `*[_type == "guidedExercise" && slug.current == $slug && !(_id in path("drafts.**"))]`,
    { slug: SLUG },
  );
  if (docs.length !== 1)
    throw new Error(`Expected 1 published tool "${SLUG}", found ${docs.length}.`);
  const doc = docs[0]!;
  if (doc.kind !== 'reflection') throw new Error(`"${SLUG}" is not a reflection tool.`);
  const same = JSON.stringify(doc.screensDesign ?? null) === JSON.stringify(value);
  console.log(`${same ? 'same' : 'SET '} screensDesign on ${String(doc._id)} (${SLUG})`);
  if (!EXECUTE) return console.log('Dry run - pass --execute to write.');
  if (same) return;

  const backupDir = path.join(HERE, 'reflection-designs', 'backups');
  mkdirSync(backupDir, { recursive: true });
  const backup = path.join(
    backupDir,
    `${SLUG}.${new Date().toISOString().replace(/[:.]/g, '-')}.json`,
  );
  writeFileSync(backup, JSON.stringify(doc, null, 2));
  console.log(`Backup saved: ${path.relative(REPO_ROOT, backup)}`);

  const res = await fetch(`${BASE}/mutate/${DATASET}?returnIds=true`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${envVar('SANITY_API_WRITE_TOKEN')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      mutations: [
        { patch: { id: doc._id, ifRevisionID: doc._rev, set: { screensDesign: value } } },
      ],
    }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(`Write failed (nothing applied): ${JSON.stringify(body)}`);

  const [after] = await query<Json[]>(`*[_id == $id]{screensDesign}`, { id: doc._id });
  if (!after || !parseReflectionDesign(after.screensDesign)) {
    throw new Error('Written, but the read-back did not parse. Restore from the backup.');
  }
  console.log('Written and read back: the app accepts it.');
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
