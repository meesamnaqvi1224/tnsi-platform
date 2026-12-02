import { beforeEach, describe, expect, it, vi } from 'vitest';

const access = vi.fn();
const consent = vi.fn();
vi.mock('./journal-access', () => ({ requireJournalAccess: () => access() }));
vi.mock('./journal-consent', () => ({ getJournalConsent: (id: string) => consent(id) }));

const { getExerciseJournalState } = await import('./exercise-journal');

describe('getExerciseJournalState', () => {
  beforeEach(() => vi.clearAllMocks());

  it('is ready once the notice is acknowledged', async () => {
    access.mockResolvedValue({ id: 'u1' });
    consent.mockResolvedValue({ status: 'granted' });
    expect(await getExerciseJournalState()).toBe('ready');
  });

  it('asks for the notice first when it is required or withdrawn', async () => {
    access.mockResolvedValue({ id: 'u1' });
    for (const status of ['required', 'withdrawn']) {
      consent.mockResolvedValue({ status });
      expect(await getExerciseJournalState()).toBe('consent');
    }
  });

  it('is off when the journal is switched off or unavailable', async () => {
    access.mockRejectedValue(new Error('REFLECTIONS_DISABLED'));
    expect(await getExerciseJournalState()).toBe('off');
  });

  it('fails closed if consent cannot be read', async () => {
    access.mockResolvedValue({ id: 'u1' });
    consent.mockRejectedValue(new Error('db'));
    expect(await getExerciseJournalState()).toBe('off');
  });
});
