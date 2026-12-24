/**
 * Checks every screen design in `scripts/reflection-designs/` offline, with the same parser the app
 * uses (`parseReflectionDesign`). Reads no credentials and writes nothing: it only says which files the
 * app would accept, and for each, the step count and which optional parts it has.
 *
 * Usage:
 *   pnpm --filter @tnsi/cms exec tsx scripts/check-reflection-designs.ts
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { droppedText, mainScreens, parseReflectionDesign } from '@tnsi/core';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'reflection-designs');

let failed = 0;
for (const file of readdirSync(DIR)
  .filter((f) => f.endsWith('.json'))
  .sort()) {
  const raw = JSON.parse(readFileSync(path.join(DIR, file), 'utf-8')) as {
    slug?: string;
    design?: unknown;
  };
  const design = parseReflectionDesign(raw.design);
  const slugOk = raw.slug === file.replace(/\.json$/, '');
  if (!design || !slugOk) {
    failed += 1;
    console.log(`FAIL  ${file}${slugOk ? '' : ' (slug does not match the file name)'}`);
    continue;
  }
  const dropped = droppedText(raw.design, design);
  if (dropped.length > 0) {
    failed += 1;
    console.log(`FAIL  ${file} (too long, so the app would leave it out)`);
    for (const text of dropped) console.log(`        ${text}`);
    continue;
  }
  const parts = [
    `${mainScreens(design).length} steps`,
    design.screens.length > mainScreens(design).length ? 'side screens' : null,
    design.quick ? 'quick' : null,
    design.followUp ? 'follow-up' : null,
  ].filter(Boolean);
  console.log(`ok    ${file}  (${parts.join(', ')})`);
}
if (failed > 0) {
  console.log(`\n${failed} design(s) would be rejected by the app.`);
  process.exit(1);
}
