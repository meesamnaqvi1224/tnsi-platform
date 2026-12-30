import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import * as Updates from 'expo-updates';

/** Coming back to the app looks for an update, but not more than once an hour. */
const CHECK_EVERY_MS = 60 * 60 * 1000;

/**
 * An update published since this one was installed, if there is one. Starting the app already looks
 * for one and downloads it (`updates` in app.config.ts), so someone who chooses "Later" gets it the
 * next time the app starts anyway; this lets them have it now.
 *
 * Never offers anything in development, where updates are off.
 */
export function useAppUpdate() {
  const { isUpdateAvailable, isUpdatePending } = Updates.useUpdates();
  const [status, setStatus] = useState<'idle' | 'updating' | 'failed'>('idle');
  const lastCheck = useRef(0);

  useEffect(() => {
    if (!Updates.isEnabled || __DEV__) return;
    lastCheck.current = Date.now();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active' || Date.now() - lastCheck.current < CHECK_EVERY_MS) return;
      lastCheck.current = Date.now();
      Updates.checkForUpdateAsync().catch(() => undefined);
    });
    return () => subscription.remove();
  }, []);

  const update = async () => {
    setStatus('updating');
    try {
      if (!isUpdatePending) await Updates.fetchUpdateAsync();
      await Updates.reloadAsync({
        reloadScreenOptions: { backgroundColor: '#0D141C', spinner: { color: '#D9B56A' } },
      });
    } catch {
      setStatus('failed');
    }
  };

  return { ready: isUpdateAvailable || isUpdatePending, status, update };
}
