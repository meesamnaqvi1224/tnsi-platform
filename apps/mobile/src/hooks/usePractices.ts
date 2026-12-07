import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@clerk/clerk-expo';
import { useApiClient } from './useApiClient';
import { humanizeApiError } from '@/lib/api-errors';
import type { Practice, PracticesListResponse } from '@/api/types';

export type PracticesState =
  | { status: 'loading' }
  | { status: 'success'; practices: Practice[] }
  | { status: 'error'; message: string };

/**
 * The last good library, kept for the life of the app process and tied to the member it was fetched
 * for (each card carries that member's progress and saved state, so it must never be shown to
 * someone else). It lets the tab open instantly with what was last seen while a fresh copy loads
 * behind it, and keeps showing it if that refresh fails. It is memory only: nothing is written to
 * the device.
 */
let cached: { userId: string; practices: Practice[] } | null = null;

/** For tests, and for sign-out: forgets the kept library. */
export function clearPracticesCache() {
  cached = null;
}

/**
 * Fetches GET /api/v1/practices once on mount. The API already supports
 * `category`/`contentType` query params, but the Practices tab filters
 * client-side instead (see PracticeFilterBar) - the full published list is
 * small (one API call, `limit=50`), so refetching per filter tap would be
 * unnecessary network traffic for no real benefit.
 */
export function usePractices() {
  const api = useApiClient();
  const { userId } = useAuth();
  const kept = userId && cached?.userId === userId ? cached.practices : null;
  const [state, setState] = useState<PracticesState>(
    kept ? { status: 'success', practices: kept } : { status: 'loading' },
  );
  const hasData = useRef(kept !== null);

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setState({ status: 'loading' });
      try {
        const result = await api.get<PracticesListResponse>('/api/v1/practices?limit=50');
        hasData.current = true;
        if (userId) cached = { userId, practices: result.practices };
        setState({ status: 'success', practices: result.practices });
      } catch (err) {
        if (silent && hasData.current) return;
        setState({ status: 'error', message: humanizeApiError(err) });
      }
    },
    [api, userId],
  );

  useEffect(() => {
    // With a kept library the first fetch is a quiet refresh, so the tab never flashes a skeleton.
    load(hasData.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fetch-once-on-mount is intentional: `load` depends on `api`, whose identity can change every render (Clerk's `getToken` isn't guaranteed stable - see useApiClient.ts), so depending on `[load]` here would re-fire on every render instead of once per mount.
  }, []);

  const reload = useCallback(() => load(false), [load]);
  const refresh = useCallback(() => load(true), [load]);

  return { state, reload, refresh };
}
