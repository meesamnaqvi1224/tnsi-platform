import { useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { useAuth } from '@clerk/clerk-expo';
import { usePathname } from 'expo-router';
import { useAppUpdate } from '@/hooks/useAppUpdate';
import { colors, createStyles, radius, spacing } from '@/theme';
import { PrimaryButton } from './PrimaryButton';
import { ThemedText } from './ThemedText';

const TEXT = {
  title: 'A new update is here',
  body: 'Update now to get the latest version of the app. It only takes a moment, and the app will restart.',
  failed: 'The update couldn’t be downloaded. Please check your connection and try again.',
  update: 'Update now',
  later: 'Later',
};

/**
 * Tells a member that an update is ready. Only on Home, so it never comes up in the middle of a
 * practice, where restarting would lose what they had chosen or written.
 */
export function UpdatePrompt() {
  const { isSignedIn } = useAuth();
  const pathname = usePathname();
  const { ready, status, update } = useAppUpdate();
  const [later, setLater] = useState(false);
  const updating = status === 'updating';

  if (!ready || later || !isSignedIn || pathname !== '/') return null;

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => {
        if (!updating) setLater(true);
      }}
    >
      <View style={styles.backdrop}>
        <View style={styles.card} accessibilityViewIsModal>
          <ScrollView contentContainerStyle={styles.content} bounces={false}>
            <ThemedText variant="heading" accessibilityRole="header">
              {TEXT.title}
            </ThemedText>
            <ThemedText variant="body" accessibilityLiveRegion="polite">
              {status === 'failed' ? TEXT.failed : TEXT.body}
            </ThemedText>
            <View style={styles.buttons}>
              <PrimaryButton label={TEXT.update} onPress={() => void update()} loading={updating} />
              <PrimaryButton
                label={TEXT.later}
                variant="secondary"
                onPress={() => setLater(true)}
                disabled={updating}
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = createStyles(() => ({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: 'rgba(13, 20, 28, 0.6)',
  },
  card: { maxHeight: '90%', borderRadius: radius.lg, backgroundColor: colors.cream },
  content: { padding: spacing.lg, gap: spacing.md },
  buttons: { gap: spacing.sm },
}));
