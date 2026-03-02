export interface UserPreferences {
  theme: 'light' | 'dark' | 'system'
  fontSize: number
  lineNumbers: boolean
  wordWrap: boolean
  autoSave: boolean
  autoSaveInterval: number
  sidebarVisible: boolean
  lastOpenDocumentId: string | null
  syncScroll: boolean
  editorWidthRatio: number
}
