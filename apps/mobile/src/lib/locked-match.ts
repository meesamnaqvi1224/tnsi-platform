import type { TodayResponse } from '@/api/types';

/**
 * The one quiet line for a free member about the best members-only match for today's check-in, or `null`.
 * The server decides whether there is one (never after a low answer, never for paid members); the app only
 * shows it once today's check-in is in, so a match from an earlier day can never appear on its own.
 */
export function lockedMatchLine(
  data: Pick<TodayResponse, 'checkIn' | 'lockedMatch'>,
): string | null {
  const title = data.lockedMatch?.title?.trim();
  if (!data.checkIn || !title) return null;
  return `Your best match today is members-only: ${title}.`;
}
