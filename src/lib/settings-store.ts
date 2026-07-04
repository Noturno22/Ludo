"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

/**
 * Global app-settings store.
 *
 * Persisted to localStorage under the key `nti-settings` so toggles
 * made in SettingsScreen are immediately reflected in ProfileScreen
 * (and any other component subscribing to the store).
 */
export interface SettingsState {
  sound: boolean;
  vibration: boolean;
  pushNotifications: boolean;
  language: "PT" | "EN";
  theme: "Dark" | "Auto";
  showOnlineStatus: boolean;
  setSound: (v: boolean) => void;
  setVibration: (v: boolean) => void;
  setPush: (v: boolean) => void;
  setLanguage: (l: "PT" | "EN") => void;
  setTheme: (t: "Dark" | "Auto") => void;
  setShowOnline: (v: boolean) => void;
}

const DEFAULTS = {
  sound: true,
  vibration: true,
  pushNotifications: true,
  language: "PT" as const,
  theme: "Dark" as const,
  showOnlineStatus: true,
};

/**
 * Read a value from localStorage in a try/catch wrapper.
 * Used during one-time migration from the old individual keys.
 */
function readLS(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function migrateOldKeys(): Partial<SettingsState> {
  const migrated: Partial<SettingsState> = {};
  const s = readLS("nti-sound-enabled");
  if (s !== null) migrated.sound = s === "true";
  const v = readLS("nti-vibrate-enabled");
  if (v !== null) migrated.vibration = v === "true";
  const p = readLS("nti-push-enabled");
  if (p !== null) migrated.pushNotifications = p === "true";
  const pr = readLS("nti-show-online");
  if (pr !== null) migrated.showOnlineStatus = pr === "true";
  const l = readLS("nti-lang");
  if (l === "PT" || l === "EN") migrated.language = l;
  const t = readLS("nti-theme");
  if (t === "DARK" || t === "AUTO") migrated.theme = t === "DARK" ? "Dark" : "Auto";
  return migrated;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULTS,
      setSound: (v) => set({ sound: v }),
      setVibration: (v) => set({ vibration: v }),
      setPush: (v) => set({ pushNotifications: v }),
      setLanguage: (l) => set({ language: l }),
      setTheme: (t) => set({ theme: t }),
      setShowOnline: (v) => set({ showOnlineStatus: v }),
    }),
    {
      name: "nti-settings",
      storage: createJSONStorage(() => localStorage),
      // One-time migration from the old per-key localStorage scheme so
      // existing users don't lose their preferences on first load.
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        try {
          const hasSettings = !!localStorage.getItem("nti-settings");
          if (!hasSettings) {
            const migrated = migrateOldKeys();
            if (Object.keys(migrated).length > 0) {
              useSettingsStore.setState({ ...state, ...migrated });
            }
          }
        } catch {
          /* ignore */
        }
      },
    },
  ),
);

/**
 * Selector helper for non-React callers (e.g. sounds.ts).
 * Returns the current sound-enabled flag.
 */
export function isSoundEnabledNow(): boolean {
  try {
    return useSettingsStore.getState().sound;
  } catch {
    return true;
  }
}
