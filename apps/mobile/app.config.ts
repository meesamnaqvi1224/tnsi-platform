import type { ExpoConfig } from 'expo/config';

/**
 * Real brand assets: the lotus mark from Caroline's "The Nervous System
 * Institute" lockup, supplied directly by her (see
 * assets/images/icon.png / adaptive-icon.png / splash.png).
 */
const config: ExpoConfig = {
  name: 'TNSI',
  slug: 'tnsi-mobile',
  owner: 'carolinereeds-team',
  scheme: 'tnsi',
  version: '0.1.0',
  // Updates sent to the app without a new build (scripts/publish-update.mjs). "fingerprint" works out
  // from the native parts which builds can run an update, so one can never reach a build it would break.
  runtimeVersion: { policy: 'fingerprint' },
  updates: { url: 'https://u.expo.dev/d9ce255d-f07d-4ff5-afa4-0efe4518489a' },
  // Said outright because Expo otherwise guesses, and can add "web" when an update is published but not
  // when the app is built. The fingerprints then differ and no phone receives the update.
  platforms: ['ios', 'android'],
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  icon: './assets/images/icon.png',
  ios: {
    bundleIdentifier: 'org.tnsi.mobile',
    buildNumber: '1',
    supportsTablet: false,
  },
  android: {
    package: 'org.tnsi.mobile',
    versionCode: 1,
    adaptiveIcon: {
      foregroundImage: './assets/images/adaptive-icon.png',
      backgroundColor: '#0D141C',
    },
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    [
      '@react-native-community/datetimepicker',
      {
        // Android's own time picker (reminders), in the colours of the rituals.
        android: {
          timePicker: {
            headerBackground: { light: '#0F1B2D' },
            numbersSelectorColor: { light: '#AD8A3C' },
          },
        },
      },
    ],
    [
      'expo-notifications',
      {
        // Reminders are set on the phone itself; no push service is used.
        enableRemoteNotifications: false,
        icon: './assets/images/notification-icon.png',
        color: '#D9B56A',
      },
    ],
    'expo-web-browser',
    'expo-video',
    'expo-audio',
    [
      'expo-splash-screen',
      {
        image: './assets/images/splash.png',
        backgroundColor: '#0D141C',
        resizeMode: 'contain',
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission: 'Allow TNSI to access your photos to set a profile picture.',
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    router: {},
    eas: {
      projectId: 'd9ce255d-f07d-4ff5-afa4-0efe4518489a',
    },
  },
};

export default config;
