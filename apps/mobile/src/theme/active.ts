import { useSyncExternalStore } from 'react';
import * as SecureStore from 'expo-secure-store';
import { DEFAULT_THEME, THEME_IDS, palettes, type Palette, type ThemeId } from './palettes';

const STORAGE_KEY = 'app-theme';

function readStored(): ThemeId {
  try {
    // Synchronous on purpose: the very first frame must already use the chosen theme.
    const value = SecureStore.getItem(STORAGE_KEY);
    return THEME_IDS.includes(value as ThemeId) ? (value as ThemeId) : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

let active: ThemeId = readStored();
const listeners = new Set<() => void>();

export function getThemeId(): ThemeId {
  return active;
}

export function getPalette(): Palette {
  return palettes[active];
}

export function setThemeId(next: ThemeId): void {
  if (next === active) return;
  active = next;
  SecureStore.setItemAsync(STORAGE_KEY, next).catch(() => undefined);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The active theme id; components using it re-render when it changes. */
export function useThemeId(): ThemeId {
  return useSyncExternalStore(subscribe, getThemeId, getThemeId);
}

// Falling snow on the Home photo (Profile → Appearance). On unless the member turns it off.
// Kept apart from the theme so toggling it redraws only the snow, not the whole app.
const SNOW_KEY = 'app-snow';

function readSnow(): boolean {
  try {
    return SecureStore.getItem(SNOW_KEY) !== 'off';
  } catch {
    return true;
  }
}

let snowEnabled = readSnow();
const snowListeners = new Set<() => void>();

export function getSnowEnabled(): boolean {
  return snowEnabled;
}

export function setSnowEnabled(next: boolean): void {
  if (next === snowEnabled) return;
  snowEnabled = next;
  SecureStore.setItemAsync(SNOW_KEY, next ? 'on' : 'off').catch(() => undefined);
  snowListeners.forEach((listener) => listener());
}

function subscribeSnow(listener: () => void): () => void {
  snowListeners.add(listener);
  return () => snowListeners.delete(listener);
}

export function useSnowEnabled(): boolean {
  return useSyncExternalStore(subscribeSnow, getSnowEnabled, getSnowEnabled);
}
