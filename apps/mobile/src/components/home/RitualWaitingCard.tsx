import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useAuth } from '@clerk/clerk-expo';
import { useFocusEffect, useRouter } from 'expo-router';
import { Icon } from '@/components/Icon';
import { ThemedText } from '@/components/ThemedText';
import { home, homeCardStyle } from '@/components/home/homeTheme';
import { ritualWaiting, type WaitingRitual } from '@/lib/ritual-notifications';
import { spacing, createStyles } from '@/theme';

/**
 * A ritual's reminder, shown here when it is due and the phone may not send notifications. The words
 * are the reminder's own, so like it they never name the ritual or show what was written.
 */
export function RitualWaitingCard() {
  const router = useRouter();
  const { userId } = useAuth();
  const [waiting, setWaiting] = useState<WaitingRitual | null>(null);
  useFocusEffect(
    useCallback(() => {
      let current = true;
      const show = (next: WaitingRitual | null) => current && setWaiting(next);
      ritualWaiting(userId ?? null).then(show, () => show(null));
      return () => {
        current = false;
      };
    }, [userId]),
  );
  if (!waiting) return null;
  const { slug, title, body, opens } = waiting;
  return (
    <Pressable
      onPress={() =>
        router.push({
          pathname: '/practices/exercise/[slug]',
          params: { slug, open: opens, at: String(Date.now()) },
        })
      }
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${body}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.text}>
        <ThemedText variant="heading" color={home.navy}>
          {title}
        </ThemedText>
        <ThemedText variant="body" color={home.ink} style={styles.body}>
          {body}
        </ThemedText>
      </View>
      <View style={styles.chevron}>
        <Icon name="chevronRight" size={20} color={home.page} />
      </View>
    </Pressable>
  );
}

const styles = createStyles(() => ({
  card: {
    ...homeCardStyle,
    backgroundColor: home.page,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  pressed: { opacity: 0.85 },
  text: { flex: 1 },
  body: { marginTop: spacing.xs },
  chevron: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: home.bronze,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
