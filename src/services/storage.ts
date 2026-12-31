// Local persistence layer. Web: localStorage. Native: same interface would
// swap to AsyncStorage. A real backend replaces load/save with API calls —
// the rest of the app does not change.
import { Platform } from 'react-native';

const KEY = 'gymforge-state-v1';

export type SavedState = {
  name: string; goal: string; xp: number; streak: number; checkins: number;
  cheers: number; cheered: string[]; nudged: string[]; doneToday: boolean;
  meals: { name: string; kcal: number }[];
  completedDates?: string[];
};

export function loadState(): SavedState | null {
  try {
    if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as SavedState) : null;
    }
  } catch { /* corrupted save -> start fresh */ }
  return null;
}

export function saveState(state: SavedState) {
  try {
    if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
      localStorage.setItem(KEY, JSON.stringify(state));
    }
  } catch { /* storage full/blocked -> app still works in memory */ }
}
