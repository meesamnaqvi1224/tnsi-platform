import { Directory, File, Paths } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';
import type { SavedReminders } from '@tnsi/core';
import type { ExerciseResponse } from '@/api/types';

/**
 * What the phone keeps for each ritual a member has opened: its content, so it opens at once and
 * without a connection, and their reminder choices. One small file per member and ritual, in the
 * app's own folder. Nothing they choose or write in a ritual is in it (see `ritualKeptKey`).
 *
 * Every function is safe to call when storage fails: the ritual then loads from the server as usual.
 */
export type StoredRitual = { version: 1; data: ExerciseResponse; reminders: SavedReminders | null };

const folder = () => new Directory(Paths.document, 'rituals');
const file = (userId: string, slug: string) => new File(folder(), `${userId}.${slug}.json`);

/** The one place a ritual's own words may be kept (see `keepFromScreen` in core): secure storage. */
export const ritualKeptKey = (userId: string, slug: string) => `ritual.${userId}.${slug}`;

function read(from: File): StoredRitual | null {
  try {
    if (!from.exists) return null;
    const stored = JSON.parse(from.textSync()) as StoredRitual;
    return stored?.version === 1 && stored.data?.exercise?.ritual ? stored : null;
  } catch {
    return null;
  }
}

export const readRitual = (userId: string, slug: string): StoredRitual | null => {
  try {
    return read(file(userId, slug));
  } catch {
    return null;
  }
};

function write(userId: string, slug: string, stored: StoredRitual): void {
  try {
    folder().create({ intermediates: true, idempotent: true });
    file(userId, slug).write(JSON.stringify(stored));
  } catch {
    // Storage full or unavailable: the ritual still works, it just is not kept.
  }
}

/** Keeps the latest content, leaving the reminder choices as they are. */
export function keepRitualContent(userId: string, data: ExerciseResponse): void {
  const slug = data.exercise.slug;
  write(userId, slug, {
    version: 1,
    data,
    reminders: readRitual(userId, slug)?.reminders ?? null,
  });
}

export function keepRitualReminders(
  userId: string,
  slug: string,
  reminders: SavedReminders | null,
): void {
  const stored = readRitual(userId, slug);
  if (stored) write(userId, slug, { ...stored, reminders });
}

export function storedRituals(userId: string): StoredRitual[] {
  try {
    if (!folder().exists) return [];
    return folder()
      .list()
      .flatMap((f) => (f instanceof File && f.name.startsWith(`${userId}.`) ? [read(f)] : []))
      .filter((s) => s !== null);
  } catch {
    return [];
  }
}

/** Removes the ritual and everything kept for it: they can no longer open it. */
export function forgetRitual(userId: string, slug: string): void {
  try {
    file(userId, slug).delete();
  } catch {
    // Never stored.
  }
  SecureStore.deleteItemAsync(ritualKeptKey(userId, slug)).catch(() => undefined);
}

/** For a deleted account. */
export function forgetAllRituals(userId: string): void {
  for (const stored of storedRituals(userId)) forgetRitual(userId, stored.data.exercise.slug);
}
