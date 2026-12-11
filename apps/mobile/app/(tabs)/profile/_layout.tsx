import { Stack } from 'expo-router';
import { BackButton } from '@/components';
import { colors, typography } from '@/theme';

/** Profile tab's own stack: account at the root, Capacity Assessment and Membership & Access pushed on top. */
export default function ProfileLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.cream },
        headerTintColor: colors.navy,
        headerTitleStyle: { fontFamily: typography.heading.fontFamily },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: 'Profile',
          // The page title is drawn in the screen itself; the title text stays for back labels.
          headerTitle: '',
          headerStyle: { backgroundColor: colors.cream },
          headerLeft: () => <BackButton />,
        }}
      />
      <Stack.Screen
        name="progress"
        options={{ title: '', headerStyle: { backgroundColor: colors.cream } }}
      />
      <Stack.Screen
        name="reflections"
        options={{ title: '', headerStyle: { backgroundColor: colors.cream } }}
      />
      {/*
       * The editor confirms before discarding unsaved writing (see reflection.tsx's `beforeRemove`
       * listener), so - like the assessment below - it disables iOS's long-press-back menu, which
       * could pop several screens without that listener seeing a single removal.
       */}
      <Stack.Screen
        name="reflection"
        options={{
          title: '',
          headerStyle: { backgroundColor: colors.cream },
          headerBackButtonMenuEnabled: false,
        }}
      />
      <Stack.Screen
        name="membership"
        options={{ title: '', headerStyle: { backgroundColor: colors.cream } }}
      />
      {/*
       * `headerBackButtonMenuEnabled: false` disables iOS's long-press-back-
       * button menu, which can pop multiple screens at once outside the
       * `beforeRemove` listener's knowledge - exactly the caveat React
       * Navigation's own warning names for this exact "confirm before
       * leaving" pattern on native-stack. This screen has an in-progress-
       * answers confirmation (see assessment.tsx's `beforeRemove` listener)
       * that depends on every removal going through that single-tap path.
       */}
      <Stack.Screen name="assessment" options={{ title: '', headerBackButtonMenuEnabled: false }} />
    </Stack>
  );
}
