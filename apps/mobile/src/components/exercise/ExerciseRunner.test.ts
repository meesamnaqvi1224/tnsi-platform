import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * The app's exercise screen is React Native, which these plain-Node tests cannot render, so this
 * holds the behaviours of the reflection tools (approved by Caroline, 2 Dec 2026) in its source: the
 * approved safety wording comes from the one shared place, and a skippable step can be skipped.
 */
const source = readFileSync(new URL('./ExerciseRunner.tsx', import.meta.url), 'utf8');

describe('ExerciseRunner: reflection tools', () => {
  it('uses the shared approved wording rather than its own copy', () => {
    expect(source).toContain('REFLECTION_TEXT.contentNote');
    expect(source).toContain('REFLECTION_TEXT.safePlace');
    expect(source).toContain('REFLECTION_TEXT.footer');
    expect(source).toContain('REFLECTION_TEXT.whyThisWorks');
    expect(source).not.toContain('You can skip any step or stop at any time');
  });

  it('offers "Skip this step" only where the step allows it, using the shared rule', () => {
    expect(source).toContain('offersSkip(step, answers[step.id])');
    expect(source).toContain('REFLECTION_TEXT.skip');
  });

  it('still never stores or sends an answer', () => {
    expect(source).not.toMatch(/AsyncStorage|SecureStore|localStorage/);
    expect(source).not.toMatch(/api\.post\([^)]*answers\b/);
  });
});

describe('ExerciseRunner: save to my journal', () => {
  it('is offered only on a finished reflection tool, and only while My Reflections is on', () => {
    expect(source).toContain("exercise.kind === 'reflection' ? (\n              <JournalSave");
    expect(source).toContain('!features.reflections || !entry');
  });

  it('saves one guided entry with a stable id, only when the member chooses', () => {
    expect(source).toContain("entryType: 'guided'");
    expect(source).toContain('entryId.current ??= uuidV4()');
    expect(source).toContain('labels = REFLECTION_JOURNAL_TEXT');
    expect(source).toContain('labels.save');
  });

  it('shows the journal notice first when it has not been acknowledged', () => {
    expect(source).toContain("consent.view.status === 'required'");
    expect(source).toContain('consent.agree(consent.view.version)');
  });
});

describe('ExerciseRunner: the "answers" line', () => {
  it('uses the journal wording only on a reflection tool while My Reflections is on', () => {
    expect(source).toContain("exercise.kind === 'reflection' && features.reflections");
    expect(source).toContain('journalOffered ? REFLECTION_JOURNAL_TEXT.onlyHere : UI.onlyHere');
  });
});
