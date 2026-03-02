import { ref } from 'vue'
import { renderMarkdown } from '../services/markdown.service'

/**
 * Composable that manages the rendered HTML string derived from Markdown content.
 */
export function usePreview() {
  const renderedHtml = ref<string>('')

  /**
   * Render a Markdown string to HTML and store the result.
   *
   * @param content - Raw Markdown text
   */
  function renderContent(content: string): void {
    renderedHtml.value = renderMarkdown(content)
  }

  return {
    renderedHtml,
    renderContent,
  }
}
