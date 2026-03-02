import { ref, readonly } from 'vue'
import type { MarkdownDocument } from '../types/document'
import {
  getAllDocuments,
  createDocument,
  updateDocument,
  deleteDocument,
  StorageQuotaError,
} from '../services/storage.service'
import { debounce } from '../utils/debounce'
import { generateUuid } from '../utils/uuid'
import { AUTO_SAVE_DEBOUNCE_MS, STORAGE_KEYS } from '../constants/defaults'

// Lazy reference to the toast instance — set by the component that owns it.
type ShowToastFn = (message: string, type?: 'error' | 'warning' | 'info') => void
let showToast: ShowToastFn | null = null

/**
 * Register the global toast function.
 * Call this once from the root component after mounting ToastNotification.
 *
 * @param fn - Function that shows a toast notification
 */
export function registerToast(fn: ShowToastFn): void {
  showToast = fn
}

const WELCOME_CONTENT = `# 欢迎使用 Markdown 编辑器

这是一个基于 **Vue 3** + **CodeMirror 6** + **markdown-it** 构建的在线 Markdown 编辑器。

---

## 功能特性

- 实时预览（300ms 防抖）
- Markdown 语法高亮
- 代码块语法高亮
- GFM 表格支持
- 自动保存到 IndexedDB

---

## 代码示例

\`\`\`typescript
interface Document {
  id: string
  title: string
  content: string
  updatedAt: Date
}
\`\`\`

---

*开始编写你的 Markdown 文档吧！*
`

/**
 * Composable for managing markdown documents with IndexedDB persistence.
 * Provides CRUD operations and 1s debounced auto-save.
 */
export function useFileManager() {
  const files = ref<MarkdownDocument[]>([])
  const activeFileId = ref<string | null>(null)
  const isLoading = ref(false)

  /** Retrieve last opened document id from localStorage. */
  function getLastOpenDocumentId(): string | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.PREFERENCES)
      if (!raw) return null
      const prefs = JSON.parse(raw) as Record<string, unknown>
      const id = prefs['lastOpenDocumentId']
      return typeof id === 'string' ? id : null
    } catch {
      return null
    }
  }

  /** Persist last opened document id to localStorage via preferences. */
  function persistLastOpenDocumentId(id: string | null): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.PREFERENCES)
      const prefs: Record<string, unknown> = raw ? (JSON.parse(raw) as Record<string, unknown>) : {}
      prefs['lastOpenDocumentId'] = id
      localStorage.setItem(STORAGE_KEYS.PREFERENCES, JSON.stringify(prefs))
    } catch (err) {
      console.error('[useFileManager] Failed to persist lastOpenDocumentId:', err)
    }
  }

  /**
   * Load all documents from IndexedDB.
   * Restores last opened document, or opens the first document.
   * If no documents exist, creates a default welcome document.
   */
  async function loadFiles(): Promise<void> {
    isLoading.value = true
    try {
      const docs = await getAllDocuments()
      files.value = docs

      if (docs.length === 0) {
        await createFile('欢迎文档', WELCOME_CONTENT)
        return
      }

      const lastId = getLastOpenDocumentId()
      const lastDoc = lastId ? docs.find((d) => d.id === lastId) : undefined
      const targetDoc = lastDoc ?? docs[0]
      if (targetDoc) {
        activeFileId.value = targetDoc.id
      }
    } catch (err) {
      console.error('[useFileManager] Failed to load files:', err)
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Create a new document with optional initial title and content.
   * Automatically switches to the new document.
   *
   * @param title - Document title (defaults to "未命名文档 N")
   * @param content - Initial content string
   */
  async function createFile(title?: string, content = ''): Promise<void> {
    const count = files.value.length + 1
    const resolvedTitle = title ?? `未命名文档 ${count}`
    const now = new Date()
    const doc: MarkdownDocument = {
      id: generateUuid(),
      title: resolvedTitle,
      content,
      createdAt: now,
      updatedAt: now,
      size: new Blob([content]).size,
    }

    try {
      await createDocument(doc)
      files.value = [doc, ...files.value]
      activeFileId.value = doc.id
      persistLastOpenDocumentId(doc.id)
    } catch (err) {
      console.error('[useFileManager] Failed to create file:', err)
    }
  }

  /**
   * Switch the active document to the specified id.
   *
   * @param id - Document UUID to open
   */
  function openFile(id: string): void {
    const doc = files.value.find((f) => f.id === id)
    if (!doc) return
    activeFileId.value = id
    persistLastOpenDocumentId(id)
  }

  /**
   * Rename a document.
   *
   * @param id - Document UUID
   * @param newTitle - New title string
   */
  async function renameFile(id: string, newTitle: string): Promise<void> {
    const trimmed = newTitle.trim()
    if (!trimmed) return

    try {
      const updatedAt = new Date()
      await updateDocument(id, { title: trimmed, updatedAt })
      const idx = files.value.findIndex((f) => f.id === id)
      if (idx !== -1) {
        const existing = files.value[idx]
        if (existing) {
          files.value[idx] = { ...existing, title: trimmed, updatedAt }
        }
      }
    } catch (err) {
      console.error('[useFileManager] Failed to rename file:', err)
    }
  }

  /**
   * Delete a document. If the deleted document is currently active,
   * switches to the first remaining document (or null if none remain).
   *
   * @param id - Document UUID to delete
   */
  async function deleteFile(id: string): Promise<void> {
    try {
      await deleteDocument(id)
      files.value = files.value.filter((f) => f.id !== id)

      if (activeFileId.value === id) {
        const next = files.value[0] ?? null
        activeFileId.value = next?.id ?? null
        persistLastOpenDocumentId(activeFileId.value)
      }
    } catch (err) {
      console.error('[useFileManager] Failed to delete file:', err)
    }
  }

  /**
   * Persist current file content with 1s debounce.
   * Uses unknown args to satisfy debounce generic constraint, then casts.
   *
   * @param content - Updated content string
   */
  const saveContent = debounce((...args: unknown[]) => {
    const content = args[0] as string
    const id = activeFileId.value
    if (!id) return

    const updatedAt = new Date()
    const size = new Blob([content]).size
    updateDocument(id, { content, updatedAt, size })
      .then(() => {
        const idx = files.value.findIndex((f) => f.id === id)
        if (idx !== -1) {
          const existing = files.value[idx]
          if (existing) {
            files.value[idx] = { ...existing, content, updatedAt, size }
          }
        }
      })
      .catch((err: unknown) => {
        if (err instanceof StorageQuotaError) {
          showToast?.(err.message, 'error')
        }
        console.error('[useFileManager] Failed to save content:', err)
      })
  }, AUTO_SAVE_DEBOUNCE_MS)

  /** Return content of the active document, or empty string if none. */
  function getActiveContent(): string {
    const doc = files.value.find((f) => f.id === activeFileId.value)
    return doc?.content ?? ''
  }

  return {
    files: readonly(files),
    activeFileId: readonly(activeFileId),
    isLoading: readonly(isLoading),
    loadFiles,
    createFile,
    openFile,
    renameFile,
    deleteFile,
    saveContent,
    getActiveContent,
  }
}
