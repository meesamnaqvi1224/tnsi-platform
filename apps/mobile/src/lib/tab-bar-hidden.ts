import { useCallback, useSyncExternalStore } from 'react';
import { useFocusEffect } from 'expo-router';

/** Lets a screen that is only known once its content has loaded (a ritual) take the whole phone. */
let hiding = 0;
const listeners = new Set<() => void>();
const change = (by: number) => {
  hiding += by;
  listeners.forEach((l) => l());
};

export const useTabBarHidden = (): boolean =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => hiding > 0,
  );

/** Hides the tab bar while the calling screen is the one in front. */
export function useHideTabBar(): void {
  useFocusEffect(
    useCallback(() => {
      change(1);
      return () => change(-1);
    }, []),
  );
}
