import { computed } from 'vue'
import type { Ref } from 'vue'
import { exportHTML, exportPDF, exportMarkdown } from '@/services/export.service'

/**
 * Composable that wraps the export service with document awareness.
 *
 * @param title - Reactive document title
 * @param markdownContent - Reactive raw Markdown source
 * @param htmlContent - Reactive rendered HTML (used for HTML export)
 */
export function useExport(
  title: Ref<string>,
  markdownContent: Ref<string>,
  htmlContent: Ref<string>,
) {
  /** True when the document has no meaningful content. */
  const isEmpty = computed(() => markdownContent.value.trim().length === 0)

  /**
   * Export the preview as a standalone HTML file.
   * Shows an alert when the document is empty.
   */
  function exportAsHTML(): void {
    if (isEmpty.value) {
      alert('文档内容为空，无法导出。')
      return
    }
    exportHTML(title.value, htmlContent.value)
  }

  /**
   * Open the print dialog to let the user save as PDF.
   * Shows an alert when the document is empty.
   */
  function exportAsPDF(): void {
    if (isEmpty.value) {
      alert('文档内容为空，无法导出。')
      return
    }
    exportPDF()
  }

  /**
   * Download the raw Markdown source as a .md file.
   * Shows an alert when the document is empty.
   */
  function exportAsMarkdown(): void {
    if (isEmpty.value) {
      alert('文档内容为空，无法导出。')
      return
    }
    exportMarkdown(title.value, markdownContent.value)
  }

  return {
    isEmpty,
    exportAsHTML,
    exportAsPDF,
    exportAsMarkdown,
  }
}
