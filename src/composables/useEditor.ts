import { ref, computed } from 'vue'
import { debounce } from '../utils/debounce'
import type { EditorState } from '../types/editor'
import { EDITOR_DEBOUNCE_MS } from '../constants/defaults'

/**
 * Composable that manages editor content state and provides a debounced
 * change handler suitable for wiring up to the preview pipeline.
 */
export function useEditor() {
  const content = ref<string>('')

  const editorState = ref<EditorState>({
    line: 1,
    column: 1,
    wordCount: 0,
    charCount: 0,
  })

  // Callback invoked after debounce period — consumers attach preview rendering here
  let onDebouncedChange: ((value: string) => void) | null = null

  const triggerPreview = debounce((value: string) => {
    onDebouncedChange?.(value)
  }, EDITOR_DEBOUNCE_MS)

  /**
   * Register a callback to be invoked after the debounce period on content change.
   *
   * @param callback - Function receiving the latest content string
   */
  function setDebouncedChangeHandler(callback: (value: string) => void): void {
    onDebouncedChange = callback
  }

  /**
   * Handle a content change event from MarkdownEditor.
   * Updates word/char counts and schedules the debounced preview callback.
   *
   * @param value - New content string
   */
  function onContentChange(value: string): void {
    content.value = value
    const charCount = value.length
    const wordCount = value.trim() === '' ? 0 : value.trim().split(/\s+/).length
    editorState.value = {
      ...editorState.value,
      charCount,
      wordCount,
    }
    triggerPreview(value)
  }

  /**
   * Handle cursor-change events emitted by MarkdownEditor.
   *
   * @param line - 1-based line number
   * @param col - 1-based column number
   */
  function onCursorChange(line: number, col: number): void {
    editorState.value = { ...editorState.value, line, column: col }
  }

  const wordCount = computed(() => editorState.value.wordCount)
  const charCount = computed(() => editorState.value.charCount)

  /**
   * Set editor content directly (e.g. when switching files).
   * Updates the reactive ref without triggering the debounced preview callback.
   *
   * @param newContent - The content string to set
   */
  function setContent(newContent: string): void {
    content.value = newContent
  }

  return {
    content,
    editorState,
    wordCount,
    charCount,
    onContentChange,
    onCursorChange,
    setDebouncedChangeHandler,
    setContent,
  }
}
