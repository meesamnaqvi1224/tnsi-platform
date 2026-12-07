import { unstable_cache } from 'next/cache';
import { PROGRESS_REVALIDATE_SECONDS } from './config';
import { fetchProgressData } from './notion';
import type { ProgressData } from './types';

const readNotion = unstable_cache(fetchProgressData, ['admin-progress-notion'], {
  revalidate: PROGRESS_REVALIDATE_SECONDS,
});

/** The last read that worked, so a Notion outage shows older numbers instead of a blank page. */
let lastGood: ProgressData | null = null;

export interface LoadedProgress {
  data: ProgressData;
  /** True when Notion could not be read and `data` is the last good copy. */
  stale: boolean;
}

/**
 * Notion is read at most once every 15 minutes (the cache above). If a read fails, the last good
 * copy is returned and flagged `stale`; `null` only when nothing has ever been read successfully.
 */
export async function loadProgressData(): Promise<LoadedProgress | null> {
  try {
    const data = await readNotion();
    lastGood = data;
    return { data, stale: false };
  } catch (error) {
    // Name only: never log the token or anything from the response body.
    console.error(
      '[admin/progress] Notion read failed:',
      error instanceof Error ? error.name : 'unknown',
    );
    return lastGood ? { data: lastGood, stale: true } : null;
  }
}
