import { ref, watchEffect, onUnmounted } from 'vue'
import type { UserPreferences } from '../types/preferences'
import { STORAGE_KEYS } from '../constants/defaults'

type ThemeMode = UserPreferences['theme']

/**
 * Load theme preference from localStorage.
 */
function loadTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PREFERENCES)
    if (!raw) return 'system'
    const prefs = JSON.parse(raw) as Partial<UserPreferences>
    return prefs.theme ?? 'system'
  } catch {
    return 'system'
  }
}

/**
 * Persist theme to localStorage alongside existing preferences.
 */
function persistTheme(theme: ThemeMode): void {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PREFERENCES)
    const prefs = raw ? JSON.parse(raw) : {}
    prefs.theme = theme
    localStorage.setItem(STORAGE_KEYS.PREFERENCES, JSON.stringify(prefs))
  } catch (err) {
    console.error('[useTheme] Failed to persist theme:', err)
  }
}

/** Determine whether dark mode should be active. */
function resolveIsDark(theme: ThemeMode): boolean {
  if (theme === 'dark') return true
  if (theme === 'light') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

/** Apply or remove the `dark` class on <html>. */
function applyTheme(isDark: boolean): void {
  if (isDark) {
    document.documentElement.classList.add('dark')
    document.documentElement.setAttribute('data-theme', 'dark')
  } else {
    document.documentElement.classList.remove('dark')
    document.documentElement.removeAttribute('data-theme')
  }
}

/**
 * Composable for managing theme state (light / dark / system).
 * Persists selection to localStorage and reacts to system theme changes.
 */
export function useTheme() {
  const theme = ref<ThemeMode>(loadTheme())

  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')

  function syncTheme() {
    applyTheme(resolveIsDark(theme.value))
  }

  function handleSystemChange() {
    if (theme.value === 'system') {
      syncTheme()
    }
  }

  mediaQuery.addEventListener('change', handleSystemChange)

  // Reactively apply theme whenever `theme` changes
  const stopWatch = watchEffect(() => {
    syncTheme()
    persistTheme(theme.value)
  })

  /**
   * Set the active theme mode.
   *
   * @param mode - One of 'light', 'dark', or 'system'
   */
  function setTheme(mode: ThemeMode): void {
    theme.value = mode
  }

  function cleanup() {
    stopWatch()
    mediaQuery.removeEventListener('change', handleSystemChange)
  }

  onUnmounted(cleanup)

  return {
    theme,
    setTheme,
  }
}
