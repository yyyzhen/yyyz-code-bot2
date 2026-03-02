/**
 * Export service — converts the current preview to downloadable file formats.
 *
 * Supports:
 *   - HTML: full standalone HTML file with inlined CSS
 *   - PDF: browser print dialog (user selects "Save as PDF")
 *   - Markdown: raw Markdown source file
 */

/** Trigger a file download in the browser. */
function downloadBlob(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}

/** Collect all inline CSS that matches the given selector pattern from loaded stylesheets. */
function collectInlineCSS(): string {
  const sheets: string[] = []

  try {
    for (const sheet of Array.from(document.styleSheets)) {
      // Cross-origin sheets throw on cssRules access — skip them
      try {
        const rules = Array.from(sheet.cssRules ?? [])
        const text = rules.map((r) => r.cssText).join('\n')
        if (text.trim()) {
          sheets.push(text)
        }
      } catch {
        // Cross-origin or inaccessible stylesheet — skip
      }
    }
  } catch {
    // document.styleSheets not available
  }

  return sheets.join('\n\n')
}

/**
 * Export the rendered preview as a standalone HTML file.
 * All CSS is inlined so the file is self-contained.
 *
 * @param title - Document title used for the filename and <title> element
 * @param htmlContent - The rendered inner HTML from the preview element
 */
export function exportHTML(title: string, htmlContent: string): void {
  const inlineCSS = collectInlineCSS()
  const safeTitle = title.replace(/[<>&"]/g, (c) => {
    if (c === '<') return '&lt;'
    if (c === '>') return '&gt;'
    if (c === '&') return '&amp;'
    if (c === '"') return '&quot;'
    return c
  })

  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <style>
    /* Reset */
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html { font-size: 16px; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
      line-height: 1.5;
      color: #24292e;
      background-color: #ffffff;
      padding: 0;
    }
  </style>
  <style>
${inlineCSS}
  </style>
  <style>
    /* Export overrides */
    body { overflow: auto; }
    .markdown-preview {
      max-width: 860px;
      margin: 0 auto;
      padding: 48px 32px;
      height: auto;
      overflow: visible;
    }
    .mermaid-container { page-break-inside: avoid; }
  </style>
</head>
<body>
  <div class="markdown-preview">
${htmlContent}
  </div>
</body>
</html>`

  const filename = `${sanitizeFilename(title)}.html`
  downloadBlob(html, filename, 'text/html;charset=utf-8')
}

/**
 * Open the browser print dialog so the user can save as PDF.
 * A print-optimised stylesheet (defined globally) will be applied automatically.
 */
export function exportPDF(): void {
  window.print()
}

/**
 * Export the raw Markdown source as a .md file.
 *
 * @param title - Document title used for the filename
 * @param content - Raw Markdown text
 */
export function exportMarkdown(title: string, content: string): void {
  const filename = `${sanitizeFilename(title)}.md`
  downloadBlob(content, filename, 'text/markdown;charset=utf-8')
}

/**
 * Replace characters that are invalid in filenames with underscores.
 */
function sanitizeFilename(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, '_').trim() || 'untitled'
}
