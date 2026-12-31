import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseGuidedExercise } from './exercise';
import {
  isShown,
  placeAfter,
  ritualButtons,
  ritualScreen,
  ritualSteps,
  type Ritual,
  type RitualAnswers,
} from './ritual';

const folder = new URL('../../../../content/exercises/', import.meta.url);
const files = readdirSync(folder).filter((f) => /^rituals-v\d+\.json$/.test(f));
type Manifest = { exercises: { slug: string }[]; practices: { slug: string }[] };
const manifests = files.map(
  (f) => JSON.parse(readFileSync(new URL(f, folder), 'utf8')) as Manifest,
);
const rituals = manifests.flatMap((m) => m.exercises);

/** Every set of answers that one screen's own choices and toggles can make, one change at a time. */
function answersOn(ritual: Ritual): RitualAnswers[] {
  const blocks = ritual.screens.flatMap((s) => s.blocks);
  return [
    {},
    ...blocks.flatMap((b): RitualAnswers[] => {
      if (b.type === 'choice') return b.options.map((o) => ({ [b.id]: o.id }));
      if (b.type === 'picture') return b.states.map((s) => ({ [b.id]: s.id }));
      return b.type === 'toggle' ? [{ [b.id]: 'on' }] : [];
    }),
  ];
}

describe.each(rituals.map((r) => [r.slug, r] as const))('%s', (_, raw) => {
  const ritual = parseGuidedExercise(raw)?.ritual;

  it('opens', () => expect(ritual).toBeTruthy());

  it('has a way to every screen', () => {
    const r = ritual!;
    const all = answersOn(r);
    const seen = new Set<string>();
    const go = (id: string) => {
      const screen = r.screens.find((s) => s.id === id);
      if (!screen || seen.has(id)) return;
      seen.add(id);
      if (screen.role !== 'look-back' && screen.role !== 'pause') go(placeAfter(r, screen));
      if (screen.role === 'look-back') go(ritualScreen(r, 'look-back-end').id);
      for (const answers of all) {
        const b = ritualButtons(r, screen, answers, true);
        for (const x of [b.main, b.second, b.above, ...b.linksAbove, ...b.links]) if (x) go(x.to);
        for (const x of screen.blocks) {
          if (x.type === 'button' && isShown(x.when, answers)) go(x.to);
        }
      }
    };
    const starts = [
      ritualScreen(r, 'why').id,
      ritualScreen(r, 'pause').id,
      ritualSteps(r)[0]!.id,
      r.opensWith?.to,
      r.link?.to,
      r.short ? ritualScreen(r, 'quick').id : null,
      r.lookBack ? ritualScreen(r, 'look-back').id : null,
    ];
    for (const id of starts) if (id) go(id);
    expect(r.screens.map((s) => s.id).filter((id) => !seen.has(id))).toEqual([]);
  });

  it('shows none of the notes written for developers', () => {
    expect(JSON.stringify(raw)).not.toMatch(/"\| |"#+ |!\[|\b[Ss]creens? \d/);
  });
});

it('gives every ritual its place in Practices', () => {
  for (const m of manifests) {
    expect(m.practices.map((p) => p.slug)).toEqual(m.exercises.map((e) => e.slug));
  }
});
