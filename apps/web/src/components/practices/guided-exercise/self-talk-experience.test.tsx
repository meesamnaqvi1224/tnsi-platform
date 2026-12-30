import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { parseGuidedExercise, SELF_TALK_TEXT } from '@tnsi/core';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => undefined }) }));

const { SelfTalkExperience } = await import('./self-talk-experience');
const source = readFileSync(new URL('./self-talk-experience.tsx', import.meta.url), 'utf8');
const app = readFileSync(
  new URL('../../../../../mobile/src/components/exercise/SelfTalkScreens.tsx', import.meta.url),
  'utf8',
);
const manifest = JSON.parse(
  readFileSync(
    new URL('../../../../../../content/exercises/self-talk-v1.json', import.meta.url),
    'utf8',
  ),
) as { exercises: { slug: string }[] };

const open = (slug: string) => {
  const exercise = parseGuidedExercise(manifest.exercises.find((e) => e.slug === slug))!;
  return renderToStaticMarkup(
    <SelfTalkExperience
      exercise={exercise}
      script={exercise.selfTalk!}
      journal="ready"
      memberId="m1"
    />,
  )
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');
};

describe('SelfTalkExperience: start screen', () => {
  it('shows when to use it, the six steps, the privacy line and Begin', () => {
    const text = open('prove-nothing-post-it');
    expect(text).toContain('Safety · Self-talk');
    expect(text).toContain('When you feel you have to prove yourself again.');
    for (const line of ['How activated you feel.', 'Slowly, aloud or silently.'])
      expect(text).toContain(line);
    expect(text).toContain(SELF_TALK_TEXT.private);
    expect(text).toContain(SELF_TALK_TEXT.begin);
  });

  it('says "A few questions" only where there is more than one', () => {
    expect(open('self-compassion-mantras')).toContain(SELF_TALK_TEXT.reflect.several);
    expect(open('prove-nothing-post-it')).toContain(SELF_TALK_TEXT.outline.reflect.hint);
  });
});

describe('the website and the app draw the same script', () => {
  it.each([
    ['website', source],
    ['app', app],
  ])('%s: keeps only the place, never what they wrote, and records completion once', (_, code) => {
    expect(code).toContain('placeToKeep(step, answers)');
    expect(code).toContain('if (recorded.current) return;');
    expect(code).toContain('selfTalkEntry(exercise, script, answers)');
    expect(code).toContain('gentlerWords(script, answers)');
    expect(code).not.toMatch(/JSON\.stringify\(answers\)/);
  });
});
