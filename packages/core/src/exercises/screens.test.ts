import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseGuidedExercise, type ExerciseAnswers } from './exercise';
import {
  buildCard,
  cardText,
  fillTemplate,
  followUpMemory,
  mainScreens,
  nextScreenId,
  parseReflectionDesign,
  stepPosition,
  toggleBlockChoice,
  type ReflectionDesign,
} from './screens';

const fixture = JSON.parse(
  readFileSync(
    join(__dirname, '../../../cms/scripts/reflection-designs/orient-notice-name.json'),
    'utf8',
  ),
) as { design: unknown };

const design = parseReflectionDesign(fixture.design) as ReflectionDesign;
const choose = (optionId: string) => ({ kind: 'choice' as const, optionIds: [optionId] });
const write = (text: string) => ({ kind: 'text' as const, text });

describe('parseReflectionDesign', () => {
  it('accepts Orient, Notice, Name as written in the mock-ups', () => {
    expect(design).not.toBeNull();
    expect(mainScreens(design).map((s) => s.outlineTitle)).toEqual([
      'Check in',
      'Orient',
      'Notice',
      'Settle',
      'Name',
      'Your plan',
    ]);
    expect(design.quick?.items).toHaveLength(3);
    expect(design.start.quickLink).toBe('Quick version · 30 seconds');
  });

  it('drops a design whose jump goes nowhere, so the simple screen is shown instead', () => {
    const broken = structuredClone(fixture.design) as { screens: { next?: string }[] };
    broken.screens[6]!.next = 'missing';
    expect(parseReflectionDesign(broken)).toBeNull();
  });

  it('drops a design where two inputs share one answer id', () => {
    const broken = structuredClone(fixture.design) as {
      screens: { blocks: { id?: string }[] }[];
    };
    broken.screens[1]!.blocks[1]!.id = 'before';
    expect(parseReflectionDesign(broken)).toBeNull();
  });

  it('is only read for reflection tools, and never breaks the exercise around it', () => {
    const base = {
      slug: 'orient-notice-name',
      title: 'Orient, Notice, Name',
      intro: 'Intro',
      steps: [{ id: 'a', type: 'prompt', body: 'Body' }],
      closing: { heading: 'Done', message: 'Well done' },
    };
    expect(
      parseGuidedExercise({ ...base, kind: 'reflection', design: fixture.design })?.design,
    ).not.toBeNull();
    expect(
      parseGuidedExercise({ ...base, kind: 'exercise', design: fixture.design })?.design,
    ).toBeNull();
    const withBroken = parseGuidedExercise({ ...base, kind: 'reflection', design: { start: {} } });
    expect(withBroken).not.toBeNull();
    expect(withBroken?.design).toBeNull();
  });
});

describe('navigation', () => {
  it('counts only the numbered screens', () => {
    expect(stepPosition(design, 'check-in')).toEqual({ n: 1, total: 6 });
    expect(stepPosition(design, 'plan')).toEqual({ n: 6, total: 6 });
    expect(stepPosition(design, 'shorter')).toBeNull();
  });

  it('sends "Very on edge" to the shorter, body-first version, which then goes to Your plan', () => {
    expect(nextScreenId(design, 'check-in', { before: choose('very') })).toBe('shorter');
    expect(nextScreenId(design, 'check-in', { before: choose('on-edge') })).toBe('orient');
    expect(nextScreenId(design, 'check-in', {})).toBe('orient');
    expect(nextScreenId(design, 'shorter', {})).toBe('plan');
    expect(nextScreenId(design, 'plan', {})).toBe('card');
  });

  it('lets a single choice be changed or cleared', () => {
    const block = design.screens[0]!.blocks[0]!;
    if (block.type !== 'choice') throw new Error('expected a choice');
    const first = toggleBlockChoice(block, undefined, 'very');
    expect(first).toEqual(choose('very'));
    expect(toggleBlockChoice(block, first, 'settled')).toEqual(choose('settled'));
    expect(toggleBlockChoice(block, first, 'very')).toEqual({ kind: 'choice', optionIds: [] });
  });
});

describe('sentences and the card', () => {
  const answers: ExerciseAnswers = {
    before: choose('on-edge'),
    notice: choose('bracing'),
    after: choose('little'),
    plan: write('press my feet down, then name it.'),
    moment: write('Before the team meeting on Monday'),
  };

  it('puts the noticed word into the Name sentence (“This is scanning.”)', () => {
    expect(fillTemplate(design, '“This is {notice}.”', { notice: choose('scanning') })).toBe(
      '“This is scanning.”',
    );
  });

  it('never shows a sentence with a hole: unanswered or "Something else" falls back', () => {
    expect(fillTemplate(design, '“This is {notice}.”', {})).toBeNull();
    expect(
      fillTemplate(design, '“This is {notice}.”', { notice: choose('something-else') }),
    ).toBeNull();
    expect(buildCard(design, {}).quote).toBe(design.card.quoteFallback);
  });

  it('builds the alarm check as in the mock-up, with only answered rows', () => {
    const card = buildCard(design, answers);
    expect(card.quote).toBe('“This is bracing. It’s something my system is doing, not who I am.”');
    expect(card.rows).toEqual([
      { label: 'What I noticed', value: 'Bracing: tight shoulders, jaw or stomach' },
      { label: 'My plan', value: 'Press my feet down, then name it.' },
      { label: 'How on edge I felt', value: 'On edge, then a little on edge' },
    ]);
    expect(buildCard(design, { notice: choose('bracing') }).rows).toHaveLength(1);
    expect(cardText(design, 'Orient, Notice, Name', answers)).toContain(
      'My plan\nPress my feet down',
    );
  });

  it('keeps only what the follow-up needs, and only when it was answered', () => {
    expect(followUpMemory(design, answers)).toEqual({ moment: answers.moment });
    expect(followUpMemory(design, { notice: choose('bracing') })).toBeNull();
    expect(fillTemplate(design, design.followUp!.heading, { moment: answers.moment! })).toBe(
      'You planned to try it: before the team meeting on Monday.',
    );
  });
});
