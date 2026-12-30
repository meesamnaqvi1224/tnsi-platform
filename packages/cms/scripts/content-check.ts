/**
 * Checks the content the daily recommendation depends on, read-only, against the live Sanity dataset:
 *
 * 1. Practices: every published practice has at least one Developmental Condition (the first is its
 *    main one), only the five conditions as tags, and a free or paid setting (`src/lib/practice-rules`).
 *    An exercise practice must point at an exercise that exists and is published, or it cannot open.
 * 2. "Help me settle": for each of the 13 feelings and "Not sure", Caroline's two Somatic Cards or
 *    PowerDrops are published, the website has a stand-in card for each PowerDrop, and what members
 *    actually get on the app and website, paid and free (`checkSettleRouting` in @tnsi/core).
 *
 * The Studio shows the practice rules while editing, but content written by a script skips Studio
 * validation, so run this after any import or bulk change:
 *   pnpm --filter @tnsi/cms content:check
 *
 * Exits 1 when something is broken (a published practice the recommendation cannot use properly, or a
 * settle pick that is not published); differences that are by design, such as a paid card or PowerDrop being
 * swapped for free members, are listed but do not fail.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  FOLLOW_UP_ROUTING,
  checkSettleRouting,
  missingSelfTalkWording,
  parseRitual,
  parseSelfTalkScript,
  type FollowUpCandidate,
  type PatternConfidence,
} from '@tnsi/core';
import { practicePublishProblems } from '../src/lib/practice-rules';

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

async function query<T>(groq: string): Promise<T> {
  const projectId = envVar('NEXT_PUBLIC_SANITY_PROJECT_ID');
  const dataset = envVar('NEXT_PUBLIC_SANITY_DATASET');
  const res = await fetch(
    `https://${projectId}.api.sanity.io/v2024-10-01/data/query/${dataset}?${new URLSearchParams({ query: groq })}`,
    { headers: { Authorization: `Bearer ${envVar('SANITY_API_READ_TOKEN')}` } },
  );
  const body = (await res.json()) as { result?: T };
  if (!res.ok || body.result === undefined)
    throw new Error(`Sanity query failed (HTTP ${res.status}).`);
  return body.result;
}

type PracticeRow = {
  _id: string;
  title: string;
  status: string | null;
  tags: unknown[] | null;
  freeAccess: boolean | null;
  interactiveKey: string | null;
  exerciseFound: boolean | null;
  selfTalk: { kind: string | null; selfTalk: unknown } | null;
  ritual: { ritual: unknown } | null;
};

// Not drafts: a draft document is not what members see. `exerciseFound` is only set for exercise keys.
const PRACTICES = `*[_type == "practice" && !(_id in path("drafts.**"))]{
  _id, title, status, tags, freeAccess, interactiveKey,
  "exerciseFound": select(
    interactiveKey match "exercise:*" =>
      count(*[_type == "guidedExercise" && !(_id in path("drafts.**"))
        && slug.current == string::split(^.interactiveKey, ":")[1]]) > 0
  ),
  "selfTalk": *[_type == "guidedExercise" && kind == "self-talk" && !(_id in path("drafts.**"))
    && "exercise:" + slug.current == ^.interactiveKey][0]{ kind, selfTalk },
  "ritual": *[_type == "guidedExercise" && kind == "ritual" && !(_id in path("drafts.**"))
    && "exercise:" + slug.current == ^.interactiveKey][0]{ ritual }
} | order(title asc)`;

// The same items, and the same "published", as the check-in follow-up loads (CHECKIN_FOLLOW_UP_ITEMS_QUERY).
const SETTLE_ITEMS = `*[_type in ["powerDrop", "somaticCard"] && defined(slug.current) && status == "published"
  && (!defined(series) || series->status == "published")] {
  "kind": _type, "slug": slug.current, "patterns": coalesce(protectionPatterns, []),
  "isFree": coalesce(freeAccess, false)
}`;

type SettleRow = {
  kind: 'somaticCard' | 'powerDrop';
  slug: string;
  patterns: string[];
  isFree: boolean;
};

/** Same source and rule as the website's `patternConfidenceOf`. */
function confidenceTable(): (kind: SettleRow['kind'], slug: string) => PatternConfidence | null {
  const seed = JSON.parse(
    readFileSync(path.join(REPO_ROOT, 'content/protection-patterns-v1.json'), 'utf8'),
  ) as Record<'somaticCards' | 'powerDrops', Record<string, { confidence?: string }>>;
  return (kind, slug) => {
    const level = seed[kind === 'somaticCard' ? 'somaticCards' : 'powerDrops'][slug]?.confidence;
    return level === 'High' || level === 'Medium' || level === 'Low' ? level : null;
  };
}

async function main() {
  let broken = 0;
  const out: string[] = [`# Content check (${new Date().toISOString().slice(0, 10)})`, ''];

  const practices = await query<PracticeRow[]>(PRACTICES);
  const published = practices.filter((p) => p.status === 'published');
  out.push('## Practices', '');
  const rows = practices
    .map((p) => {
      const problems = practicePublishProblems(p);
      if (p.status === 'published' && p.exerciseFound === false)
        problems.push(`Its exercise "${p.interactiveKey}" is not published, so it cannot open.`);
      // A Self-Talk Script stays unpublished until Caroline has given all of its wording.
      if (p.selfTalk) {
        const script = parseSelfTalkScript(p.selfTalk.selfTalk);
        const missing = script ? missingSelfTalkWording(script) : [];
        if (!script) problems.push('Its self-talk script is incomplete, so it cannot open.');
        if (missing.length > 0) problems.push(`Wording still to come: ${missing.join('; ')}.`);
      }
      if (p.ritual && !parseRitual(p.ritual.ritual)) {
        problems.push('Its ritual is incomplete, so it cannot open.');
      }
      return { p, problems };
    })
    .filter((r) => r.problems.length > 0);
  out.push(
    `${published.length} published, ${practices.length - published.length} not published. ${rows.length === 0 ? 'No problems.' : ''}`,
  );
  for (const { p, problems } of rows) {
    if (p.status === 'published') broken++;
    out.push(
      `- ${p.status === 'published' ? '**Published**' : 'Not published'}: ${p.title} — ${problems.join(' ')}`,
    );
  }
  out.push('');

  out.push('## Help me settle', '');
  if (!FOLLOW_UP_ROUTING) {
    out.push('The routing file does not parse, so there is nothing to check.');
    broken++;
  } else {
    const confidence = confidenceTable();
    const candidates: FollowUpCandidate[] = (await query<SettleRow[]>(SETTLE_ITEMS)).map((r) => ({
      kind: r.kind,
      slug: r.slug,
      patterns: r.patterns,
      patternConfidence: confidence(r.kind, r.slug),
      isFree: r.isFree,
    }));
    const results = checkSettleRouting(FOLLOW_UP_ROUTING, candidates);
    const hard = new Set(['missing', 'web-fallback-missing', 'fewer-than-two']);
    for (const r of results) {
      const listed = r.listed
        .map(
          (l: { slug: string; found: boolean }) => `${l.slug}${l.found ? '' : ' (NOT PUBLISHED)'}`,
        )
        .join(' + ');
      out.push(`- **${r.memberText}** → ${listed}${r.problems.length === 0 ? ' ✓' : ''}`);
      for (const p of r.problems) {
        if (hard.has(p.code)) broken++;
        out.push(`  - ${hard.has(p.code) ? 'Broken' : 'Note'}: ${p.message}`);
      }
    }
  }
  out.push('');
  out.push(broken === 0 ? 'Nothing broken.' : `${broken} broken item(s) above.`);
  console.log(out.join('\n'));
  process.exit(broken === 0 ? 0 : 1);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(2);
});
