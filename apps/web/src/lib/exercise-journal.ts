import { requireJournalAccess } from './journal-access';
import { getJournalConsent } from './journal-consent';

/**
 * Whether a finished reflection tool may offer "Save to my journal" to this member:
 * `off`     - My Reflections is switched off, or the journal is unavailable (deletion pending, unreadable).
 * `consent` - available, but the member has not yet acknowledged the journal notice.
 * `ready`   - the member can save now.
 * The journal API enforces all of this again on write; this only decides what to show. Fails closed.
 */
export type ExerciseJournalState = 'off' | 'consent' | 'ready';

export async function getExerciseJournalState(): Promise<ExerciseJournalState> {
  try {
    const user = await requireJournalAccess();
    const consent = await getJournalConsent(user.id);
    return consent.status === 'granted' ? 'ready' : 'consent';
  } catch {
    return 'off';
  }
}
