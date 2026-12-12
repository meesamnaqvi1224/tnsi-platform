import { useCallback, useEffect, useState } from 'react';
import { useApiClient } from './useApiClient';
import { humanizeApiError, isMembershipRequiredError } from '@/lib/api-errors';
import type { ExerciseResponse } from '@/api/types';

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
 */
export function useExercise(slug: string) {
  const api = useApiClient();
  const [state, setState] = useState<ExerciseState>({ status: 'loading' });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const data = await api.get<ExerciseResponse>(`/api/v1/exercises/${encodeURIComponent(slug)}`);
      setState({ status: 'success', data });
    } catch (err) {
      setState(
        isMembershipRequiredError(err)
          ? { status: 'locked' }
          : { status: 'error', message: humanizeApiError(err) },
      );
    }
  }, [api, slug]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- standard fetch-on-mount
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fetch-once-on-mount is intentional: `load` depends on `api`, whose identity can change every render (see useApiClient.ts), so depending on `[load]` would re-fire on every render.
  }, []);

  return { state, reload: load };
}
