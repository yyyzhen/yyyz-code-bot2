import { reactive, readonly } from 'vue'
import type { UserPreferences } from '../types/preferences'
import { DEFAULT_PREFERENCES, STORAGE_KEYS } from '../constants/defaults'

/**
 * Load preferences from localStorage, falling back to defaults for any missing field.
 */
function loadPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PREFERENCES)
    if (!raw) return { ...DEFAULT_PREFERENCES }
    const parsed = JSON.parse(raw) as Partial<UserPreferences>
    return { ...DEFAULT_PREFERENCES, ...parsed }
  } catch {
    // If JSON is malformed, return defaults silently
    return { ...DEFAULT_PREFERENCES }
  }
}

/**
 * Composable that wraps localStorage for UserPreferences read/write.
 *
 * @returns Reactive preferences object and methods to persist changes
 */
export function useStorage() {
  const preferences = reactive<UserPreferences>(loadPreferences())

  /**
   * Return a snapshot of the current preferences.
   */
  function getPreferences(): UserPreferences {
    return { ...preferences }
  }

  /**
   * Overwrite all preferences with the provided object and persist to localStorage.
   *
   * @param prefs - Complete preferences object
   */
  function savePreferences(prefs: UserPreferences): void {
    Object.assign(preferences, prefs)
    try {
      localStorage.setItem(STORAGE_KEYS.PREFERENCES, JSON.stringify(preferences))
    } catch (err) {
      console.error('[useStorage] Failed to save preferences:', err)
    }
  }

  /**
   * Update a single preference key and persist to localStorage.
   *
   * @param key - Key of UserPreferences to update
   * @param value - New value for the key
   */
  function updatePreference<K extends keyof UserPreferences>(key: K, value: UserPreferences[K]): void {
    preferences[key] = value
    try {
      localStorage.setItem(STORAGE_KEYS.PREFERENCES, JSON.stringify(preferences))
    } catch (err) {
      console.error('[useStorage] Failed to update preference:', err)
    }
  }

  return {
    preferences: readonly(preferences),
    getPreferences,
    savePreferences,
    updatePreference,
  }
}
