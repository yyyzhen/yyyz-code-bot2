import MarkdownIt from 'markdown-it'
import type Token from 'markdown-it/lib/token.mjs'
import { initHighlight, highlightCode } from './highlight.service'

// Initialise highlight.js languages on module load
initHighlight()

/**
 * Custom fence renderer that intercepts mermaid code blocks and wraps them
 * in a container recognised by the Mermaid renderer (added in Phase 4).
 * All other fenced blocks go through highlight.js.
 */
function buildFenceRenderer(md: MarkdownIt) {
  return (tokens: Token[], idx: number): string => {
    const token = tokens[idx]
    if (!token) return ''

    // Extract language from the info string (e.g. "```typescript" → "typescript")
    const info = token.info ? md.utils.escapeHtml(token.info.trim()) : ''
    const lang = info.split(/\s+/)[0] ?? ''
    const rawCode = token.content

    if (lang === 'mermaid') {
      // Phase 4 will replace this placeholder with actual Mermaid rendering
      const escaped = md.utils.escapeHtml(rawCode)
      return `<div class="mermaid-container"><pre class="mermaid">${escaped}</pre></div>\n`
    }

    const highlighted = highlightCode(rawCode, lang)
    const langClass = lang ? ` class="hljs language-${md.utils.escapeHtml(lang)}"` : ' class="hljs"'
    return `<pre><code${langClass}>${highlighted}</code></pre>\n`
  }
}

const md = new MarkdownIt({
  // Do not render raw HTML tags for XSS safety
  html: false,
  // Auto-convert URL-like strings to anchor tags
  linkify: true,
  // Enable smart typography (em-dashes, ellipses, etc.)
  typographer: true,
  // Wire up highlight.js for fenced code blocks (used as fallback before custom fence rule)
  highlight(code: string, lang: string): string {
    const highlighted = highlightCode(code, lang)
    const langClass = lang ? ` class="hljs language-${lang}"` : ' class="hljs"'
    return `<pre><code${langClass}>${highlighted}</code></pre>\n`
  },
})

// Override the fence rule to support mermaid blocks
md.renderer.rules['fence'] = buildFenceRenderer(md)

/**
 * Render a Markdown string to an HTML string.
 *
 * @param content - Raw Markdown text
 * @returns Sanitised HTML string ready for v-html binding
 */
export function renderMarkdown(content: string): string {
  if (!content) return ''
  return md.render(content)
}
