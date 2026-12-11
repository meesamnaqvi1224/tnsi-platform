import { StyleSheet } from 'react-native';
import { getThemeId } from './active';
import type { ThemeId } from './palettes';

/**
 * `StyleSheet.create`, but built per theme. The factory runs lazily the first
 * time a style is read under each theme, so `colors.*` / `home.*` inside it
 * resolve against the theme that is active at render time. The root layout
 * remounts the app when the theme changes, so every screen re-reads its styles.
 */
export function createStyles<T extends StyleSheet.NamedStyles<T>>(factory: () => T): T {
  const cache: Partial<Record<ThemeId, T>> = {};
  const resolve = (): T => {
    const id = getThemeId();
    return (cache[id] ??= StyleSheet.create(factory()));
  };
  return new Proxy({} as T, {
    get: (_target, key) => resolve()[key as keyof T],
    has: (_target, key) => key in resolve(),
    ownKeys: () => Reflect.ownKeys(resolve()),
    getOwnPropertyDescriptor: (_target, key) => {
      const value = resolve()[key as keyof T];
      return value === undefined ? undefined : { value, enumerable: true, configurable: true };
    },
  });
}
