import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-expo';
import { useApiClient } from './useApiClient';
import { humanizeApiError, isMembershipRequiredError } from '@/lib/api-errors';
import { setRitualReminders } from '@/lib/ritual-notifications';
import { forgetRitual, keepRitualContent, readRitual } from '@/lib/ritual-store';
import { ApiRequestError, type ExerciseResponse } from '@/api/types';

export type ExerciseState =
  | { status: 'loading' }
  | { status: 'success'; data: ExerciseResponse }
  | { status: 'error'; message: string }
  // The practice is in the paid library and this member is on Free (403 MEMBERSHIP_REQUIRED):
  // an expected state, shown as the membership notice rather than an error to retry.
  | { status: 'locked' };

/**
 * Fetches GET /api/v1/exercises/[slug] once per visit: the exercise's content (steps, summary and
 * closing) from the CMS via the server, and the practice it is recorded against. A member who cannot
 * open the practice comes back as `locked`; an exercise that is not published, as an error. Neither
 * carries any content.
 *
 * A ritual that was opened before opens at once from the phone, connection or not, while the latest
 * wording is fetched for next time: changing the words under someone in the middle of it would not do.
 */
export function useExercise(slug: string) {
  const api = useApiClient();
  const { userId } = useAuth();
  const [stored] = useState(() => (userId && slug ? readRitual(userId, slug) : null));
  const [state, setState] = useState<ExerciseState>(
    stored ? { status: 'success', data: stored.data } : { status: 'loading' },
  );

  const load = useCallback(async () => {
    if (!stored) setState({ status: 'loading' });
    try {
      const data = await api.get<ExerciseResponse>(`/api/v1/exercises/${encodeURIComponent(slug)}`);
      if (userId && data.exercise.ritual) keepRitualContent(userId, data);
      if (!stored) setState({ status: 'success', data });
    } catch (err) {
      const locked = isMembershipRequiredError(err);
      const gone = err instanceof ApiRequestError && err.status === 404;
      if (stored && userId && (locked || gone)) {
        // They can no longer open it, so it must not go on inviting them back.
        const ritual = stored.data.exercise.ritual!;
        forgetRitual(userId, slug);
        setRitualReminders(slug, ritual.reminders, null).catch(() => undefined);
      } else if (stored) return;
      setState(locked ? { status: 'locked' } : { status: 'error', message: humanizeApiError(err) });
    }
  }, [api, slug, stored, userId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- standard fetch-on-mount
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fetch-once-on-mount is intentional: `load` depends on `api`, whose identity can change every render (see useApiClient.ts), so depending on `[load]` would re-fire on every render.
  }, []);

  return { state, reload: load };
}
