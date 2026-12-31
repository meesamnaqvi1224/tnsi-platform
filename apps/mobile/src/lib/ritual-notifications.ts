import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  circleWaiting,
  isExerciseSlug,
  parseSavedReminders,
  plannedReminders,
  withinLimit,
  type PlannedReminder,
} from '@tnsi/core';
import { storedRituals } from './ritual-store';

/**
 * A ritual's reminders as notifications the phone sends itself: nothing goes through a server, and no
 * push service is used. What to send and when is decided by `plannedReminders` in core.
 *
 * iPhones keep at most 64 waiting notifications per app, so every ritual's reminders are put on the
 * phone together: the soonest `MOST_WAITING`. The rest take their place as earlier ones are sent.
 */
const MOST_WAITING = 60;
const PREFIX = 'ritual:';
const CHANNEL = 'reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Android needs the channel before it will even ask for permission. */
async function prepareChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Reminders',
    importance: Notifications.AndroidImportance.DEFAULT,
    // The words never name a ritual, so they are fine on a locked screen.
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
}

/** Asks the phone's own permission question if it has not been answered yet. */
export async function allowReminders(): Promise<boolean> {
  await prepareChannel();
  const now = await Notifications.getPermissionsAsync();
  if (now.granted) return true;
  if (!now.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: false, allowBadge: false },
  });
  return asked.granted;
}

function triggerFor(t: PlannedReminder['trigger']): Notifications.NotificationTriggerInput {
  const types = Notifications.SchedulableTriggerInputTypes;
  if (t.type === 'date') return { type: types.DATE, date: t.at, channelId: CHANNEL };
  const time = { hour: t.hour, minute: t.minute, channelId: CHANNEL };
  return t.type === 'daily'
    ? { type: types.DAILY, ...time }
    : { type: types.WEEKLY, weekday: t.weekday, ...time };
}

async function cancelStartingWith(prefix: string): Promise<void> {
  const waiting = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    waiting
      .filter((n) => n.identifier.startsWith(prefix))
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

// One at a time: two changes at once could otherwise cancel or repeat each other's reminders.
let queue: Promise<void> = Promise.resolve();
const inTurn = (run: () => Promise<void>): Promise<void> => {
  const next = queue.then(run);
  queue = next.catch(() => undefined);
  return next;
};

/**
 * Makes what is waiting on the phone match what is stored: this member's reminders, and nobody else's.
 * Runs on every start and sign-in, and whenever a choice changes. Never asks for permission. Signed
 * out (`null`), the phone sends nothing.
 */
export const syncAllRitualReminders = (userId: string | null): Promise<void> =>
  inTurn(async () => {
    await cancelStartingWith(PREFIX);
    if (!userId || !(await Notifications.getPermissionsAsync()).granted) return;
    await prepareChannel();
    const now = new Date();
    const planned = storedRituals(userId).flatMap(({ data, reminders }) => {
      const { slug, ritual } = data.exercise;
      const saved = ritual && parseSavedReminders(reminders, ritual.reminders);
      return ritual && saved
        ? plannedReminders(ritual.reminders, saved, now).map((p) => ({ ...p, slug }))
        : [];
    });
    // Together: one after another, four weeks of reminders kept the person waiting for seconds.
    await Promise.all(
      withinLimit(planned, MOST_WAITING).map((p) =>
        Notifications.scheduleNotificationAsync({
          identifier: `${PREFIX}${p.slug}:${p.id}`,
          content: { title: p.title, body: p.body, data: { ritual: p.slug, open: p.opens } },
          trigger: triggerFor(p.trigger),
        }),
      ),
    );
  });

export type WaitingRitual = { slug: string } & NonNullable<ReturnType<typeof circleWaiting>>;

/** The part of a ritual that is due now, when the phone may not send its reminder. */
export async function ritualWaiting(userId: string | null): Promise<WaitingRitual | null> {
  if (!userId) return null;
  const now = new Date();
  for (const { data, reminders } of storedRituals(userId)) {
    const { slug, ritual } = data.exercise;
    const saved = ritual && parseSavedReminders(reminders, ritual.reminders);
    if (!ritual?.reminders.circle || !saved?.circle) continue;
    const due = circleWaiting(ritual.reminders.circle, saved.circle, saved.done, now);
    if (due && !(await Notifications.getPermissionsAsync()).granted) return { slug, ...due };
  }
  return null;
}

/** What a tapped notification should open, or `null` when it is not one of ours. */
export function openedReminder(
  response: Notifications.NotificationResponse,
): { slug: string; open: string; sentAt: Date; daily: boolean } | null {
  const { request, date } = response.notification;
  const slug = request.content.data?.ritual;
  const open = request.content.data?.open;
  if (!request.identifier.startsWith(PREFIX) || !isExerciseSlug(slug)) return null;
  return {
    slug,
    open: typeof open === 'string' ? open : 'start',
    // Seconds on some platforms, milliseconds on others.
    sentAt: new Date(date < 1e12 ? date * 1000 : date),
    daily: request.identifier.startsWith(`${PREFIX}${slug}:daily-`),
  };
}
