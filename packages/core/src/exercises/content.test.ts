import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { exerciseInteractiveKey, guidedExerciseSlug, parseGuidedExercise } from './exercise';

/**
 * The exercises in `content/exercises/exercises-v1.json` are what gets imported into the CMS. This
 * fails if any of them stops being something the apps will accept (a half-valid exercise would show
 * "not available"), and checks each practice record points at an exercise that exists.
 */
const manifest = JSON.parse(
  readFileSync(new URL('../../../../content/exercises/exercises-v1.json', import.meta.url), 'utf8'),
) as { exercises: unknown[]; practices: { slug: string; tags: string[] }[] };

describe('content/exercises/exercises-v1.json', () => {
  it('has only exercises the apps will accept', () => {
    expect(manifest.exercises.length).toBeGreaterThan(0);
    for (const raw of manifest.exercises) {
      const parsed = parseGuidedExercise(raw);
      expect(parsed, `exercise ${(raw as { slug?: string }).slug}`).not.toBeNull();
    }
  });

  it('gives every exercise exactly one practice record, tagged with a condition', () => {
    const slugs = manifest.exercises.map((e) => (e as { slug: string }).slug).sort();
    expect(manifest.practices.map((p) => p.slug).sort()).toEqual(slugs);
    for (const p of manifest.practices) {
      expect(p.tags.length).toBeGreaterThan(0);
      expect(
        guidedExerciseSlug({
          contentType: 'interactive',
          interactiveKey: exerciseInteractiveKey(p.slug),
        }),
      ).toBe(p.slug);
    }
  });

  it('keeps the before/after exercise comparing two scales of the same length', () => {
    const e = parseGuidedExercise(
      manifest.exercises.find((x) => (x as { slug: string }).slug === 'state-before-after'),
    );
    expect(e?.summary?.compare).toHaveLength(1);
  });
});

/**
 * The reflection tools (first set) in `content/exercises/reflection-tools-v1.json`: the first five Safety
 * tools and the fifteen Participation tools, in the wording Caroline approved on 2 Dec 2026.
 */
const reflection = JSON.parse(
  readFileSync(
    new URL('../../../../content/exercises/reflection-tools-v1.json', import.meta.url),
    'utf8',
  ),
) as { exercises: Record<string, unknown>[]; practices: { slug: string; tags: string[] }[] };

describe('content/exercises/reflection-tools-v1.json', () => {
  it('holds the first five Safety tools and the fifteen Participation tools, all valid', () => {
    expect(reflection.exercises).toHaveLength(20);
    for (const raw of reflection.exercises) {
      const parsed = parseGuidedExercise(raw);
      expect(parsed, `tool ${raw.slug as string}`).not.toBeNull();
      expect(parsed!.kind).toBe('reflection');
      expect(parsed!.whyThisWorks, `${raw.slug as string} has a Why this works`).toBeTruthy();
    }
    const tags = reflection.practices.map((p) => p.tags[0]);
    expect(tags.filter((t) => t === 'Safety')).toHaveLength(5);
    expect(tags.filter((t) => t === 'Participation')).toHaveLength(15);
  });

  it('gives every tool exactly one practice record, and no slug clashes with an existing exercise', () => {
    const slugs = reflection.exercises.map((e) => e.slug as string).sort();
    expect(reflection.practices.map((p) => p.slug).sort()).toEqual(slugs);
    const existing = new Set(manifest.exercises.map((e) => (e as { slug: string }).slug));
    for (const slug of slugs) expect(existing.has(slug), slug).toBe(false);
    for (const p of reflection.practices) {
      expect(
        guidedExerciseSlug({
          contentType: 'interactive',
          interactiveKey: exerciseInteractiveKey(p.slug),
        }),
      ).toBe(p.slug);
    }
  });

  it('puts the content note on the heavier tools and the safe-place line on the speak-up tools', () => {
    const by = (slug: string) =>
      parseGuidedExercise(reflection.exercises.find((e) => e.slug === slug))!;
    for (const slug of ['protective-pattern-mapping', 'thank-the-protector'])
      expect(by(slug).contentNote).toBe(true);
    for (const slug of ['taking-the-seat', 'known-inventory', 'one-true-sentence'])
      expect(by(slug).safePlace).toBe(true);
  });

  it('keeps the Softening Question on a ten-point scale, compared before and after', () => {
    const e = parseGuidedExercise(
      reflection.exercises.find((x) => x.slug === 'softening-question'),
    )!;
    const scales = e.steps.filter((s) => s.type === 'scale');
    expect(scales).toHaveLength(2);
    expect(scales.every((s) => s.type === 'scale' && s.max === 10)).toBe(true);
    expect(e.summary?.compare).toHaveLength(1);
  });

  it('follows the approved wording rules: no deep breaths, no practitioner sharing, no outcome promises', () => {
    const all = JSON.stringify(reflection.exercises);
    expect(all).not.toMatch(/deep breath/i);
    expect(all).not.toMatch(/practitioner/i);
    expect(all).not.toMatch(/\b(color|center|stabilize|organize)\b/i);
    expect(all).not.toMatch(/tells the brain|breaks the loop|prevents burnout/i);
  });
});

/**
 * The reflection tools (second file) in `content/exercises/reflection-tools-v2.json`: A Gentle No, with
 * the boundary scripts approved by the owner on 4 Dec 2026.
 */
const reflectionV2 = JSON.parse(
  readFileSync(
    new URL('../../../../content/exercises/reflection-tools-v2.json', import.meta.url),
    'utf8',
  ),
) as { exercises: Record<string, unknown>[]; practices: { slug: string; tags: string[] }[] };

describe('content/exercises/reflection-tools-v2.json', () => {
  it('holds A Gentle No as a valid reflection tool with the safe-place line and a Why this works', () => {
    expect(reflectionV2.exercises).toHaveLength(1);
    const e = parseGuidedExercise(reflectionV2.exercises[0])!;
    expect(e).not.toBeNull();
    expect(e.slug).toBe('a-gentle-no');
    expect(e.kind).toBe('reflection');
    expect(e.safePlace).toBe(true);
    expect(e.whyThisWorks).toBeTruthy();
    expect(e.steps.map((s) => s.type)).toEqual([
      'text',
      'prompt',
      'prompt',
      'text',
      'text',
      'text',
    ]);
  });

  it('gives it one practice record, and no slug clashes with any other exercise', () => {
    expect(reflectionV2.practices.map((p) => p.slug)).toEqual(['a-gentle-no']);
    expect(reflectionV2.practices[0]!.tags).toEqual(['Availability']);
    const taken = new Set([
      ...manifest.exercises.map((e) => (e as { slug: string }).slug),
      ...reflection.exercises.map((e) => e.slug as string),
    ]);
    expect(taken.has('a-gentle-no')).toBe(false);
  });

  it('follows the approved wording rules', () => {
    const all = JSON.stringify(reflectionV2.exercises);
    expect(all).not.toMatch(/deep breath/i);
    expect(all).not.toMatch(/practitioner|community/i);
    expect(all).not.toMatch(/\b(color|center|stabilize|organize)\b/i);
    expect(all).not.toMatch(/tells the brain|breaks the loop|prevents burnout|guilt-free/i);
  });
});

/** The 24 near-ready reflection tools in `content/exercises/reflection-tools-v3.json`. */
const reflection3 = JSON.parse(
  readFileSync(
    new URL('../../../../content/exercises/reflection-tools-v3.json', import.meta.url),
    'utf8',
  ),
) as { exercises: Record<string, unknown>[]; practices: { slug: string; tags: string[] }[] };

describe('content/exercises/reflection-tools-v3.json', () => {
  it('holds 24 valid reflection tools, each with a Why this works', () => {
    expect(reflection3.exercises).toHaveLength(24);
    for (const raw of reflection3.exercises) {
      const parsed = parseGuidedExercise(raw);
      expect(parsed, `tool ${raw.slug as string}`).not.toBeNull();
      expect(parsed!.kind).toBe('reflection');
      expect(parsed!.whyThisWorks, `${raw.slug as string} has a Why this works`).toBeTruthy();
    }
  });

  it('gives every tool one practice record tagged with a condition, and no slug clashes with other files', () => {
    const slugs = reflection3.exercises.map((e) => e.slug as string).sort();
    expect(reflection3.practices.map((p) => p.slug).sort()).toEqual(slugs);
    expect(new Set(slugs).size).toBe(24);
    const others = [...manifest.exercises, ...reflection.exercises].map(
      (e) => (e as { slug: string }).slug,
    );
    for (const slug of slugs) expect(others.includes(slug), slug).toBe(false);
    for (const p of reflection3.practices) {
      expect(['Safety', 'Capacity', 'Availability']).toContain(p.tags[0]);
      expect(
        guidedExerciseSlug({
          contentType: 'interactive',
          interactiveKey: exerciseInteractiveKey(p.slug),
        }),
      ).toBe(p.slug);
    }
  });

  it('puts the safe-place line on the speak-up and ask-for-help tools', () => {
    const by = (slug: string) =>
      parseGuidedExercise(reflection3.exercises.find((e) => e.slug === slug))!;
    for (const slug of [
      'five-percent-lean',
      'boundaried-yes',
      'people-pleasing-reflection',
      'a-daily-statement',
    ])
      expect(by(slug).safePlace, slug).toBe(true);
  });

  it('follows the approved wording rules', () => {
    const all = JSON.stringify(reflection3.exercises);
    expect(all).not.toMatch(/deep breath/i);
    expect(all).not.toMatch(/practitioner/i);
    expect(all).not.toMatch(/\b(color|center|stabilize|organize)\b/i);
    expect(all).not.toMatch(/tells the brain|breaks the loop|prevents burnout/i);
    expect(all).not.toMatch(/trauma|nervous system|polyvagal|\bheal(s|ing)?\b/i);
  });
});
