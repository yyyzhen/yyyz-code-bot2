import type { UserPreferences } from '../types/preferences'

export const DEFAULT_PREFERENCES: Readonly<UserPreferences> = {
  theme: 'system',
  fontSize: 14,
  lineNumbers: true,
  wordWrap: true,
  autoSave: true,
  autoSaveInterval: 1000,
  sidebarVisible: true,
  lastOpenDocumentId: null,
  syncScroll: true,
  editorWidthRatio: 0.5,
}

export const STORAGE_KEYS = {
  PREFERENCES: 'md-editor-preferences',
} as const

export const DB_NAME = 'markdown-editor-db'
export const DB_VERSION = 1

export const EDITOR_DEBOUNCE_MS = 300
export const AUTO_SAVE_DEBOUNCE_MS = 1000

export const MIN_EDITOR_RATIO = 0.3
export const MAX_EDITOR_RATIO = 0.7
