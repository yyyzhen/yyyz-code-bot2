import { ref, type Ref } from 'vue'

/**
 * Composable that synchronises scroll positions between an editor and a preview pane.
 *
 * The formula used for scroll synchronisation:
 *   targetScrollTop = targetScrollHeight * (sourceScrollTop / sourceScrollHeight)
 *
 * A lock flag prevents the reverse-sync triggered by programmatic scrolling from
 * starting another round of synchronisation (infinite-loop prevention).
 */
export function useSyncScroll() {
  const enabled: Ref<boolean> = ref(true)

  // Lock flag: when we programmatically scroll the target we set this to true
  // so the target's scroll listener does not trigger a reverse sync.
  let isSyncing = false
  // rAF handle so we only queue one frame at a time
  let rafHandle: number | null = null

  /**
   * Calculate the proportional scroll position.
   *
   * @param sourceScrollTop - Current scrollTop of the source element
   * @param sourceScrollHeight - Full scrollHeight of the source element
   * @param targetScrollHeight - Full scrollHeight of the target element
   * @returns Desired scrollTop for the target element
   */
  function calculateTarget(
    sourceScrollTop: number,
    sourceScrollHeight: number,
    targetScrollHeight: number,
  ): number {
    if (sourceScrollHeight <= 0) return 0
    const ratio = sourceScrollTop / sourceScrollHeight
    return Math.round(targetScrollHeight * ratio)
  }

  /**
   * Handle a scroll event from the editor. Syncs the preview to match.
   *
   * @param editorScrollEl - The scrollable DOM element inside the editor
   * @param previewScrollEl - The scrollable DOM element inside the preview
   */
  function onEditorScroll(editorScrollEl: HTMLElement, previewScrollEl: HTMLElement): void {
    if (!enabled.value || isSyncing) return

    if (rafHandle !== null) {
      cancelAnimationFrame(rafHandle)
    }

    rafHandle = requestAnimationFrame(() => {
      rafHandle = null
      isSyncing = true
      const target = calculateTarget(
        editorScrollEl.scrollTop,
        editorScrollEl.scrollHeight - editorScrollEl.clientHeight,
        previewScrollEl.scrollHeight - previewScrollEl.clientHeight,
      )
      previewScrollEl.scrollTop = target
      // Release the lock after the browser has processed the scroll event
      requestAnimationFrame(() => {
        isSyncing = false
      })
    })
  }

  /**
   * Handle a scroll event from the preview. Syncs the editor to match.
   *
   * @param previewScrollEl - The scrollable DOM element inside the preview
   * @param editorScrollEl - The scrollable DOM element inside the editor
   */
  function onPreviewScroll(previewScrollEl: HTMLElement, editorScrollEl: HTMLElement): void {
    if (!enabled.value || isSyncing) return

    if (rafHandle !== null) {
      cancelAnimationFrame(rafHandle)
    }

    rafHandle = requestAnimationFrame(() => {
      rafHandle = null
      isSyncing = true
      const target = calculateTarget(
        previewScrollEl.scrollTop,
        previewScrollEl.scrollHeight - previewScrollEl.clientHeight,
        editorScrollEl.scrollHeight - editorScrollEl.clientHeight,
      )
      editorScrollEl.scrollTop = target
      requestAnimationFrame(() => {
        isSyncing = false
      })
    })
  }

  return {
    /** Whether scroll sync is active. Can be toggled at runtime. */
    enabled,
    onEditorScroll,
    onPreviewScroll,
  }
}
