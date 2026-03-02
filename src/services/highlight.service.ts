import hljs from 'highlight.js/lib/core'

// Language imports — only register the languages we need to keep bundle size small
import javascript from 'highlight.js/lib/languages/javascript'
import typescript from 'highlight.js/lib/languages/typescript'
import python from 'highlight.js/lib/languages/python'
import java from 'highlight.js/lib/languages/java'
import c from 'highlight.js/lib/languages/c'
import cpp from 'highlight.js/lib/languages/cpp'
import csharp from 'highlight.js/lib/languages/csharp'
import go from 'highlight.js/lib/languages/go'
import rust from 'highlight.js/lib/languages/rust'
import bash from 'highlight.js/lib/languages/bash'
import shell from 'highlight.js/lib/languages/shell'
import xml from 'highlight.js/lib/languages/xml' // covers html
import css from 'highlight.js/lib/languages/css'
import json from 'highlight.js/lib/languages/json'
import yaml from 'highlight.js/lib/languages/yaml'
import sql from 'highlight.js/lib/languages/sql'
import markdown from 'highlight.js/lib/languages/markdown'
import php from 'highlight.js/lib/languages/php'
import ruby from 'highlight.js/lib/languages/ruby'
import dockerfile from 'highlight.js/lib/languages/dockerfile'
import diff from 'highlight.js/lib/languages/diff'

let isInitialized = false

/**
 * Register all required highlight.js languages.
 * Safe to call multiple times — subsequent calls are no-ops.
 */
export function initHighlight(): void {
  if (isInitialized) return

  hljs.registerLanguage('javascript', javascript)
  hljs.registerLanguage('typescript', typescript)
  hljs.registerLanguage('python', python)
  hljs.registerLanguage('java', java)
  hljs.registerLanguage('c', c)
  hljs.registerLanguage('cpp', cpp)
  hljs.registerLanguage('csharp', csharp)
  hljs.registerLanguage('go', go)
  hljs.registerLanguage('rust', rust)
  hljs.registerLanguage('bash', bash)
  hljs.registerLanguage('shell', shell)
  hljs.registerLanguage('xml', xml)
  hljs.registerLanguage('html', xml) // alias
  hljs.registerLanguage('css', css)
  hljs.registerLanguage('json', json)
  hljs.registerLanguage('yaml', yaml)
  hljs.registerLanguage('sql', sql)
  hljs.registerLanguage('markdown', markdown)
  hljs.registerLanguage('php', php)
  hljs.registerLanguage('ruby', ruby)
  hljs.registerLanguage('dockerfile', dockerfile)
  hljs.registerLanguage('diff', diff)

  hljs.configure({ throwUnescapedHTML: false })

  isInitialized = true
}

/**
 * Highlight a code string for a given language.
 * Falls back to escaped plain text if the language is unrecognised.
 *
 * @param code - Raw source code string
 * @param language - Language identifier (e.g. 'typescript')
 * @returns HTML string with syntax-highlight class attributes
 */
export function highlightCode(code: string, language: string): string {
  if (!isInitialized) {
    initHighlight()
  }

  const lang = language.toLowerCase()

  if (lang && hljs.getLanguage(lang)) {
    try {
      return hljs.highlight(code, { language: lang }).value
    } catch {
      // Fall through to auto-detect
    }
  }

  // Auto-detect for unknown languages, with relevance threshold
  try {
    const result = hljs.highlightAuto(code)
    if (result.relevance > 5) {
      return result.value
    }
  } catch {
    // Fall through to plain text
  }

  // Escape HTML entities for plaintext fallback
  return code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
