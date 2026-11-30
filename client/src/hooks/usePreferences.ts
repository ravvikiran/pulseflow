import { useCallback, useSyncExternalStore } from "react";

const STORAGE_KEY = "pulseflow_preferences";

export type ThemePreference = "dark" | "light" | "system";
export type LandingPage = "home" | "india" | "crypto" | "us";

export interface UserPreferences {
  theme: ThemePreference;
  defaultLandingPage: LandingPage;
  /** Seconds between automatic refreshes of the scanner pages. */
  scannerRefreshInterval: number;
  /** Seconds between automatic refreshes of sector heatmaps. */
  heatmapRefreshInterval: number;
  /** When false, nothing refetches on a timer; use the Refresh buttons. */
  autoRefresh: boolean;
  /** Turns off animations and transitions. */
  performanceMode: boolean;
  alertEmail: boolean;
  alertEmailAddress: string | null;
  alertTelegram: boolean;
  alertTelegramHandle: string | null;
  alertInApp: boolean;
  alertVolumeSpike: boolean;
  alertEmaCrossover: boolean;
  alertBreakout: boolean;
  alertSectorMomentum: boolean;
  alertSensitivity: "low" | "medium" | "high";
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: "dark",
  defaultLandingPage: "home",
  scannerRefreshInterval: 120,
  heatmapRefreshInterval: 60,
  autoRefresh: true,
  performanceMode: false,
  alertEmail: false,
  alertEmailAddress: null,
  alertTelegram: false,
  alertTelegramHandle: null,
  alertInApp: true,
  alertVolumeSpike: true,
  alertEmaCrossover: true,
  alertBreakout: true,
  alertSectorMomentum: true,
  alertSensitivity: "medium",
};

function load(): UserPreferences {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as Partial<UserPreferences>;
      // Keep only keys that still exist, so removed settings don't linger.
      const known = Object.fromEntries(
        Object.entries(parsed).filter(([k]) => k in DEFAULT_PREFERENCES),
      );
      return { ...DEFAULT_PREFERENCES, ...known };
    }
  } catch {
    // unreadable storage: fall back to defaults
  }
  return DEFAULT_PREFERENCES;
}

// One store for the whole app, so Settings changes apply everywhere at once.
let current: UserPreferences = typeof localStorage === "undefined" ? DEFAULT_PREFERENCES : load();
const listeners = new Set<() => void>();

function persist(next: UserPreferences) {
  current = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // storage full or blocked: keep the in-memory value
  }
  listeners.forEach(l => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function getPreferences(): UserPreferences {
  return current;
}

/** Read preferences anywhere in the app; re-renders when they change. */
export function usePreferenceValues(): UserPreferences {
  return useSyncExternalStore(subscribe, getPreferences, () => DEFAULT_PREFERENCES);
}

/**
 * Polling interval for a query: the given milliseconds, or false when the
 * user has turned auto-refresh off.
 */
export function useLiveInterval(ms: number): number | false {
  const { autoRefresh } = usePreferenceValues();
  return autoRefresh ? ms : false;
}

/** Polling interval for scanner results, from Settings (false when auto-refresh is off). */
export function useScannerInterval(): number | false {
  const { autoRefresh, scannerRefreshInterval } = usePreferenceValues();
  return autoRefresh ? Math.max(30, scannerRefreshInterval) * 1000 : false;
}

/** Polling interval for heatmaps, from Settings (false when auto-refresh is off). */
export function useHeatmapInterval(): number | false {
  const { autoRefresh, heatmapRefreshInterval } = usePreferenceValues();
  return autoRefresh ? Math.max(30, heatmapRefreshInterval) * 1000 : false;
}

export function usePreferences() {
  const preferences = usePreferenceValues();
  const updatePreferences = useCallback((updates: Partial<UserPreferences>) => {
    persist({ ...current, ...updates });
  }, []);
  const resetPreferences = useCallback(() => persist(DEFAULT_PREFERENCES), []);
  return { preferences, updatePreferences, resetPreferences, isSaving: false, isLoading: false };
}
