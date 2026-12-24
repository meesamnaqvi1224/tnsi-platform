import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@clerk/clerk-expo';
import { useApiClient } from './useApiClient';
import { humanizeApiError } from '@/lib/api-errors';
import type { LibrarySection } from '@tnsi/core';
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
let cached: Map<string, { userId: string; practices: Practice[] }> = new Map();

/** For tests, and for sign-out: forgets the kept library. */
export function clearPracticesCache() {
  cached = new Map();
}

const ALL = 'all';

/**
 * Fetches GET /api/v1/practices once on mount, and again when `section` changes. Without a
 * section it is the library as a whole, capped at 50 (the app is guided by the check-in, not a
 * catalogue). With one of Caroline's six titles it is everything under that title, in full.
 * Search runs client-side over what is loaded.
 */
export function usePractices(section: LibrarySection | null = null) {
  const api = useApiClient();
  const { userId } = useAuth();
  const key = section ?? ALL;
  const keptEntry = cached.get(key);
  const kept = userId && keptEntry?.userId === userId ? keptEntry.practices : null;
  const [state, setState] = useState<PracticesState>(
    kept ? { status: 'success', practices: kept } : { status: 'loading' },
  );
  const hasData = useRef(kept !== null);
  // The title on screen now. A reply for a title the member has since left is kept for later but
  // never shown over the current one.
  const shownKey = useRef(key);

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setState({ status: 'loading' });
      try {
        const path = section
          ? `/api/v1/practices?section=${section}&limit=200`
          : '/api/v1/practices?limit=50';
        const result = await api.get<PracticesListResponse>(path);
        hasData.current = true;
        if (userId) cached.set(key, { userId, practices: result.practices });
        if (shownKey.current !== key) return;
        setState({ status: 'success', practices: result.practices });
      } catch (err) {
        if (shownKey.current !== key) return;
        if (silent && hasData.current) return;
        setState({ status: 'error', message: humanizeApiError(err) });
      }
    },
    [api, userId, section, key],
  );

  // A different title shows what was last seen for it (if anything) while its fresh copy loads.
  useEffect(() => {
    if (shownKey.current === key) return;
    shownKey.current = key;
    const entry = cached.get(key);
    const keptForTitle = userId && entry?.userId === userId ? entry.practices : null;
    hasData.current = keptForTitle !== null;
    setState(keptForTitle ? { status: 'success', practices: keptForTitle } : { status: 'loading' });
    load(hasData.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the title changes; see the mount effect below for why `load` is not a dependency.
  }, [key]);

  useEffect(() => {
    // With a kept library the first fetch is a quiet refresh, so the tab never flashes a skeleton.
    load(hasData.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fetch-once-on-mount is intentional: `load` depends on `api`, whose identity can change every render (Clerk's `getToken` isn't guaranteed stable - see useApiClient.ts), so depending on `[load]` here would re-fire on every render instead of once per mount.
  }, []);

  const reload = useCallback(() => load(false), [load]);
  const refresh = useCallback(() => load(true), [load]);

  return { state, reload, refresh };
}
