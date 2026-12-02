import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { parseGuidedExercise } from '@tnsi/core';

/**
 * The reusable exercise screen: the opening screen shows the exercise's own words and promises that
 * answers stay on the device, and the source holds the behaviours a server render cannot run (focus,
 * recording completion once, and never sending an answer anywhere).
 */

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => undefined }) }));

const { ExerciseExperience, EXERCISE_UI } = await import('./exercise-experience');
const { readFileSync } = await import('node:fs');
const source = readFileSync(new URL('./exercise-experience.tsx', import.meta.url), 'utf8');
const recorder = readFileSync(
  new URL('../../../lib/record-exercise-completion.ts', import.meta.url),
  'utf8',
);

const exercise = parseGuidedExercise({
  slug: 'early-warning-signs',
  title: 'Early Warning Signs',
  subtitle: 'Noticing sooner',
  intro: 'Notice the first signs that your system is getting stretched.',
  durationLabel: 'About 3 minutes',
  steps: [{ id: 'a', type: 'prompt', body: 'Take a breath.' }],
  closing: { heading: 'All done', message: 'That is enough for now.' },
})!;

const html = renderToStaticMarkup(<ExerciseExperience exercise={exercise} />);
const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

describe('ExerciseExperience: opening screen', () => {
  it('shows the exercise title, subtitle, introduction and length', () => {
    expect(text).toContain('Early Warning Signs');
    expect(text).toContain('Noticing sooner');
    expect(text).toContain('Notice the first signs that your system is getting stretched.');
    expect(text).toContain('About 3 minutes');
  });

  it('tells the member their answers are not saved, and offers one way forward and one way out', () => {
    expect(text).toContain(EXERCISE_UI.onlyHere);
    expect(text).toContain(EXERCISE_UI.begin);
    expect(html).toContain('href="/dashboard/practices"');
  });
});

describe('ExerciseExperience: behaviour', () => {
  it('records completion once, when the closing screen is reached, and only the slug is sent', () => {
    expect(source).toContain('recordExerciseCompletion(exercise.slug)');
    expect(source).toContain('recorded.current');
    expect(recorder).toContain('body: JSON.stringify({ completed: true, progressPct: 1 })');
    expect(recorder).toContain('(slug: string)');
  });

  it('keeps answers in memory only: no storage and no request carries them', () => {
    expect(source).not.toMatch(/localStorage|sessionStorage|indexedDB|document\.cookie/);
    expect(source).not.toMatch(/fetch\(/);
  });

  it('moves focus to each new screen heading and labels its controls', () => {
    expect(source).toContain('headingRef.current?.focus()');
    expect(source).toContain('role="progressbar"');
    expect(source).toContain('radiogroup');
  });
});

describe('ExerciseExperience: reflection tools', () => {
  const tool = parseGuidedExercise({
    slug: 'protective-pattern-mapping',
    title: 'Protective Pattern Mapping',
    intro: 'Look at one protective habit.',
    kind: 'reflection',
    contentNote: true,
    safePlace: true,
    whyThisWorks: 'Looking at it from the outside can help.',
    steps: [
      {
        id: 'feel',
        type: 'choice',
        question: 'What changed?',
        options: [
          { id: 'a', label: 'A little calmer' },
          { id: 'b', label: 'About the same' },
        ],
        skippable: true,
      },
    ],
    closing: { heading: 'All done', message: 'That is enough for now.' },
  })!;
  const toolText = renderToStaticMarkup(<ExerciseExperience exercise={tool} />)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');

  it('labels it a reflection tool and shows the content note and the safe-place line before Begin', () => {
    expect(toolText).toContain('Reflection tool');
    expect(toolText).toContain('This tool asks you to think about something difficult.');
    expect(toolText).toContain('Choose a place that feels safe.');
  });

  it('shows neither note, and the plain label, for an ordinary exercise', () => {
    expect(text).toContain('Guided exercise');
    expect(text).not.toContain('This tool asks you to think about something difficult.');
    expect(text).not.toContain('Choose a place that feels safe.');
  });

  it('offers "Skip this step", the Why this works panel and the approved footer from the shared wording', () => {
    expect(source).toContain('REFLECTION_TEXT.skip');
    expect(source).toContain('offersSkip(step, answer)');
    expect(source).toContain('REFLECTION_TEXT.whyThisWorks');
    expect(source).toContain('exercise.whyThisWorks');
    expect(source).toContain('REFLECTION_TEXT.footer');
  });
});

describe('ExerciseExperience: save to my journal', () => {
  it('is offered only for a reflection tool, only when the server says journal is available', () => {
    expect(source).toContain("journal = 'off'");
    expect(source).toContain("exercise.kind === 'reflection' ? buildJournalEntry");
    expect(source).toContain("journal !== 'off' && journalEntry");
  });

  it('saves one guided entry, with a stable id so a retry cannot duplicate it', () => {
    expect(source).toContain("entryType: 'guided'");
    expect(source).toContain("status: 'saved'");
    expect(source).toContain('entryId.current ??= crypto.randomUUID()');
  });

  it('asks for the journal notice first when it has not been acknowledged, then carries on', () => {
    expect(source).toContain("journal === 'consent' ? setSave('consent')");
    expect(source).toContain("save === 'consent' && journal === 'ready'");
  });

  it('saves nothing at completion: the member chooses', () => {
    expect(source).not.toMatch(/useEffect[^;]*saveToJournal\(\)[^;]*phase\.kind === 'closing'/);
    expect(
      renderToStaticMarkup(<ExerciseExperience exercise={exercise} journal="ready" />),
    ).not.toContain('Save to my journal');
  });
});

describe('ExerciseExperience: the "answers" line stays true next to the save button', () => {
  it('keeps the original line unless the journal is offered on a reflection tool', () => {
    expect(source).toContain(
      'journalOffered ? REFLECTION_JOURNAL_TEXT.onlyHere : EXERCISE_UI.onlyHere',
    );
    expect(source).toContain("exercise.kind === 'reflection' && journal !== 'off'");
  });
});
