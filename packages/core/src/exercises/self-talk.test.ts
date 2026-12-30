import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseGuidedExercise } from './exercise';
import {
  afterStep,
  canLeaveStep,
  chosenWords,
  emptySelfTalkAnswers,
  gentlerWords,
  howIFelt,
  missingSelfTalkWording,
  offersYou,
  OWN_PHRASE,
  parsePlace,
  parseSelfTalkScript,
  placeToKeep,
  selfTalkEntry,
  type SelfTalkAnswers,
  type SelfTalkScript,
} from './self-talk';

const manifest = JSON.parse(
  readFileSync(new URL('../../../../content/exercises/self-talk-v1.json', import.meta.url), 'utf8'),
) as {
  exercises: { slug: string; title: string; selfTalk: Record<string, unknown> }[];
  practices: { slug: string; tags: string[]; librarySection: string }[];
};
const script = (slug: string): SelfTalkScript =>
  parseGuidedExercise(manifest.exercises.find((e) => e.slug === slug))!.selfTalk!;
const answers = (over: Partial<SelfTalkAnswers> = {}): SelfTalkAnswers => ({
  ...emptySelfTalkAnswers(),
  ...over,
});

describe('content/exercises/self-talk-v1.json', () => {
  it('holds the eleven scripts that have screens, all valid', () => {
    expect(manifest.exercises).toHaveLength(11);
    for (const raw of manifest.exercises) {
      const e = parseGuidedExercise(raw);
      expect(e, raw.slug).not.toBeNull();
      expect(e!.kind).toBe('self-talk');
      // An older app draws these instead of the screens.
      expect(e!.steps.length).toBeGreaterThan(2);
      expect(e!.selfTalk!.phrases.every((p) => p.gentler)).toBe(true);
    }
  });

  it('gives each one practice under Self-Talk Scripts: four Safety, seven Capacity', () => {
    expect(manifest.practices.map((p) => p.slug)).toEqual(manifest.exercises.map((e) => e.slug));
    expect(manifest.practices.every((p) => p.librarySection === 'self-talk-scripts')).toBe(true);
    const main = manifest.practices.map((p) => p.tags[0]);
    expect(main.filter((t) => t === 'Safety')).toHaveLength(4);
    expect(main.filter((t) => t === 'Capacity')).toHaveLength(7);
  });

  it('uses no slug that another exercise already has', () => {
    const files = ['exercises-v1', ...[1, 2, 3, 4].map((n) => `reflection-tools-v${n}`)];
    const taken = files.flatMap((f) =>
      (
        JSON.parse(
          readFileSync(new URL(`../../../../content/exercises/${f}.json`, import.meta.url), 'utf8'),
        ) as { exercises: { slug: string }[] }
      ).exercises.map((e) => e.slug),
    );
    for (const e of manifest.exercises) expect(taken).not.toContain(e.slug);
  });
});

describe('parseSelfTalkScript', () => {
  const raw = () => structuredClone(manifest.exercises[1]!.selfTalk);
  it('refuses a script with anything essential missing', () => {
    expect(parseSelfTalkScript(raw())).not.toBeNull();
    for (const key of ['mode', 'eyebrow', 'whenToUse', 'wordsNote', 'phrases', 'questions'])
      expect(parseSelfTalkScript({ ...raw(), [key]: undefined }), key).toBeNull();
    expect(parseSelfTalkScript({ ...raw(), questions: ['A question?', ''] })).toBeNull();
  });
  it('needs "Instead of" words on every pair', () => {
    expect(parseSelfTalkScript({ ...raw(), phrases: [{ id: 'a', text: 'Words' }] })).toBeNull();
  });
});

describe('wording still to come', () => {
  it('lists the shared messages and the "You" version, so a script cannot go live with a gap', () => {
    const missing = missingSelfTalkWording(script('prove-nothing-post-it'));
    expect(missing).toHaveLength(10);
    expect(missing).toContain('Notice your body: message for "Tighter"');
    expect(missing.at(-1)).toMatch(/^"You" version of “?"?I was born worthy/);
  });
  it('hides the I / You switch until every phrase has both', () => {
    const s = script('power-phrases');
    expect(offersYou(s)).toBe(false);
    expect(offersYou({ ...s, phrases: s.phrases.map((p) => ({ ...p, you: 'You' })) })).toBe(true);
  });
});

describe('the phrase is carried through', () => {
  const s = script('power-phrases');
  const second = s.phrases[1]!;
  it('shows the chosen phrase, and only its gentler words', () => {
    const a = answers({ phrase: second.id });
    expect(chosenWords(s, a)).toBe(second.text);
    expect(gentlerWords(s, a)).toEqual([second.gentler]);
  });
  it('uses their own words, which have no gentler version', () => {
    const a = answers({ phrase: OWN_PHRASE, own: ' I can rest. ' });
    expect(chosenWords(s, a)).toBe('I can rest.');
    expect(gentlerWords(s, a)).toEqual([]);
  });
  it('needs a phrase before leaving The words, and nothing anywhere else', () => {
    expect(canLeaveStep(s, 'words', answers())).toBe(false);
    expect(canLeaveStep(s, 'words', answers({ phrase: OWN_PHRASE, own: '  ' }))).toBe(false);
    expect(canLeaveStep(s, 'words', answers({ phrase: second.id }))).toBe(true);
    expect(canLeaveStep(s, 'arrive', answers())).toBe(true);
    expect(canLeaveStep(script('avoiding-breaks'), 'words', answers())).toBe(true);
  });
  it('shows both gentler lines and the first "Try" line on the pairs', () => {
    const pairs = script('trauma-informed-language');
    expect(gentlerWords(pairs, answers())).toHaveLength(2);
    expect(chosenWords(pairs, answers())).toBe(pairs.phrases[0]!.text);
  });
});

describe('where Next goes', () => {
  it('"Very" leads to the shorter version, on arriving and after the words', () => {
    expect(afterStep('arrive', answers({ arrive: 'very' }))).toBe('shorter');
    expect(afterStep('body', answers({ now: 'very' }))).toBe('shorter');
  });
  it('otherwise follows the steps to the finish', () => {
    expect(afterStep('arrive', answers())).toBe('settle');
    expect(afterStep('words', answers({ arrive: 'very' }))).toBe('truth');
    expect(afterStep('reflect', answers())).toBe('finish');
  });
});

describe('the last screen and what is saved', () => {
  it('says how they felt, before and after', () => {
    expect(howIFelt(answers({ arrive: 'somewhat', now: 'calm' }))).toBe(
      'Somewhat activated, then calm',
    );
    expect(howIFelt(answers({ now: 'calm' }))).toBe('Calm');
    expect(howIFelt(answers({ arrive: 'calm', now: 'calm' }))).toBe('Calm');
    expect(howIFelt(answers())).toBeNull();
  });
  it('saves the words and only what they answered', () => {
    const e = { slug: 'pushing-through-exhaustion', title: 'T' };
    const s = script(e.slug);
    expect(selfTalkEntry(e, s, answers()).content).toBe(`“${s.phrases[0]!.text}”`);
    const full = selfTalkEntry(e, s, answers({ arrive: 'somewhat', notes: [' Sleep ', ''] }));
    expect(full.content).toContain('How I felt\nSomewhat activated');
    expect(full.content).toContain('What my body needs\nSleep');
  });
});

describe('"Your place is saved"', () => {
  const s = script('power-phrases');
  it('comes back to the same step with the same answers', () => {
    const a = answers({ arrive: 'somewhat', phrase: s.phrases[2]!.id, truth: 'partly' });
    const kept = JSON.parse(JSON.stringify(placeToKeep('body', a))) as unknown;
    expect(parsePlace(kept, s)).toEqual({ step: 'body', answers: a });
  });
  it('never keeps anything they wrote', () => {
    const a = answers({ phrase: OWN_PHRASE, own: 'private words', notes: ['private note'] });
    const kept = placeToKeep('reflect', a);
    expect(JSON.stringify(kept)).not.toContain('private');
    // Their own words are gone, so they return to where they wrote them.
    expect(kept.step).toBe('words');
  });
  it('starts again from anything unexpected', () => {
    for (const bad of [null, 'x', {}, { step: 'nope', answers: {} }])
      expect(parsePlace(bad, s)).toBeNull();
  });
});
