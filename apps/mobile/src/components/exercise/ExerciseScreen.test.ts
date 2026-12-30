import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * The exercise route is React Native, which these plain-Node tests cannot render, so this holds the
 * behaviour in its source. Found on 16 Dec 2026: opening a second tool from a link outside the app,
 * while a tool's result card was on screen, kept the first tool's card and answers, because the
 * router reuses the open screen and only changes its `slug`, and the exercise is fetched once per
 * mount. Every exercise must therefore get a fresh body, keyed by its slug.
 */
const source = readFileSync(
  new URL('../../../app/(tabs)/practices/exercise/[slug].tsx', import.meta.url),
  'utf8',
);

describe('exercise route: a new tool starts fresh', () => {
  it('keys the exercise body by slug, and by the reminder that opened it', () => {
    expect(source).toContain(
      "<ExerciseBody key={`${slug}:${at ?? ''}`} slug={slug} open={open} />",
    );
  });

  it('fetches the exercise inside the keyed body, not in the route itself', () => {
    const route = source.slice(
      source.indexOf('export default function ExerciseScreen'),
      source.indexOf('function ExerciseBody'),
    );
    expect(route).not.toContain('useExercise(');
    expect(source.slice(source.indexOf('function ExerciseBody'))).toContain('useExercise(slug)');
  });
});
