import { ActivityIndicator, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { isExerciseSlug } from '@tnsi/core';
import { ErrorNotice, PrimaryButton, ThemedText } from '@/components';
import { ExerciseRunner } from '@/components/exercise/ExerciseRunner';
import { ReflectionScreens } from '@/components/exercise/ReflectionScreens';
import { RitualScreens } from '@/components/exercise/RitualScreens';
import { SelfTalkScreens } from '@/components/exercise/SelfTalkScreens';
import { useExercise } from '@/hooks/useExercise';
import { MembershipLockedNotice } from '@/components/membership/MembershipLockedNotice';
import { stepBack } from '@/lib/practices-back';
import { TAB_BAR_SPACE } from '@/lib/tab-bar-layout';
import { colors, spacing, createStyles } from '@/theme';

/**
 * A guided exercise: the reusable exercise screen, drawn from the exercise's CMS content. It draws
 * its own chrome (the stack header is off for this route).
 *
 * A link from outside the app (or a notification) can open a different exercise while this screen is
 * already showing one: the router then keeps this screen and only changes its `slug`. Keying the body
 * by slug makes every exercise start fresh - its own fetch, first screen and empty answers - instead
 * of keeping the previous exercise's content, step and answers on screen.
 */
export default function ExerciseScreen() {
  // `open` and `at` come from a ritual's reminder: the screen it opens, and when it was sent.
  const params = useLocalSearchParams<{ slug: string; open?: string; at?: string }>();
  const { slug: rawSlug, open, at } = params;
  const slug = isExerciseSlug(rawSlug) ? rawSlug : '';
  return <ExerciseBody key={`${slug}:${at ?? ''}`} slug={slug} open={open} />;
}

function ExerciseBody({ slug, open }: { slug: string; open?: string }) {
  const router = useRouter();
  const { state, reload } = useExercise(slug);

  if (!slug) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centered}>
          <ThemedText variant="heading">This exercise isn&apos;t available.</ThemedText>
          <PrimaryButton label="Go back" onPress={() => stepBack(router)} style={styles.button} />
        </View>
      </SafeAreaView>
    );
  }

  if (state.status === 'loading') {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centered}>
          <ActivityIndicator color={colors.bronze} />
        </View>
      </SafeAreaView>
    );
  }

  if (state.status === 'locked') {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centered}>
          <MembershipLockedNotice message="This exercise is part of the full Regulation Suite™ library, available with a membership." />
          <PrimaryButton
            label="Go back"
            variant="secondary"
            onPress={() => stepBack(router)}
            style={styles.button}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (state.status === 'error') {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centered}>
          <ErrorNotice message={state.message} onRetry={reload} />
          <PrimaryButton
            label="Go back"
            variant="secondary"
            onPress={() => stepBack(router)}
            style={styles.button}
          />
        </View>
      </SafeAreaView>
    );
  }

  const { exercise } = state.data;
  if (exercise.ritual) {
    return <RitualScreens exercise={exercise} ritual={exercise.ritual} open={open} />;
  }
  if (exercise.selfTalk) return <SelfTalkScreens exercise={exercise} script={exercise.selfTalk} />;
  // Caroline's screen design when the tool has a valid one; otherwise the simple step-by-step screen.
  return exercise.design ? (
    <ReflectionScreens exercise={exercise} design={exercise.design} />
  ) : (
    <ExerciseRunner exercise={exercise} photoUrl={state.data.thumbnailUrl ?? null} />
  );
}

const styles = createStyles(() => ({
  safeArea: { flex: 1, paddingBottom: TAB_BAR_SPACE, backgroundColor: colors.cream },
  centered: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  button: { marginTop: spacing.lg },
}));
