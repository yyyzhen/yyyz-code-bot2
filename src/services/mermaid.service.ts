/**
 * Mermaid service — lazy-loads Mermaid.js and renders diagrams in the preview.
 *
 * Mermaid is a large library (~1 MB), so it is loaded on first use via
 * dynamic import to keep the initial bundle small.
 */

type MermaidModule = typeof import('mermaid')

let mermaidModule: MermaidModule | null = null
let initPromise: Promise<MermaidModule> | null = null
let isConfigured = false

/**
 * Lazily load and return the Mermaid module.
 * Subsequent calls return the cached module without re-importing.
 */
async function getMermaid(): Promise<MermaidModule> {
  if (mermaidModule) return mermaidModule

  if (!initPromise) {
    initPromise = import('mermaid').then((mod) => {
      mermaidModule = mod
      return mod
    })
  }

  return initPromise
}

/**
 * Initialise Mermaid with preferred options.
 * Called once before the first render.
 *
 * @param theme - Mermaid colour theme ('default' | 'dark' | 'neutral')
 */
export async function initMermaid(theme: 'default' | 'dark' | 'neutral' = 'default'): Promise<void> {
  if (isConfigured) return

  const mermaid = await getMermaid()
  mermaid.default.initialize({
    startOnLoad: false,
    theme,
    securityLevel: 'strict',
    fontFamily: '"JetBrains Mono", "Fira Code", Consolas, monospace',
  })
  isConfigured = true
}

/**
 * Re-initialise Mermaid when the app theme changes between light and dark.
 * This resets the configuration so the next render picks up the new theme.
 *
 * @param theme - Mermaid colour theme
 */
export async function updateMermaidTheme(theme: 'default' | 'dark' | 'neutral'): Promise<void> {
  const mermaid = await getMermaid()
  mermaid.default.initialize({
    startOnLoad: false,
    theme,
    securityLevel: 'strict',
  })
}

/**
 * Render all `.mermaid` elements found inside the given container.
 * Elements that fail to render are replaced with a Chinese error message.
 *
 * @param container - The DOM element to search within (defaults to document.body)
 */
export async function renderMermaid(container: HTMLElement = document.body): Promise<void> {
  const nodes = Array.from(container.querySelectorAll<HTMLElement>('pre.mermaid'))
  if (nodes.length === 0) return

  await initMermaid()
  const mermaid = await getMermaid()

  // Assign unique ids so Mermaid can target each element independently
  nodes.forEach((node, index) => {
    if (!node.id) {
      node.id = `mermaid-diagram-${Date.now()}-${index}`
    }
    // Reset any previous render result so Mermaid re-processes the element
    node.removeAttribute('data-processed')
  })

  try {
    await mermaid.default.run({ nodes })
  } catch {
    // mermaid.run() may throw if one or more diagrams have syntax errors.
    // Fall back to per-node rendering so valid diagrams still display.
    await renderNodesIndividually(nodes, mermaid)
  }
}

/**
 * Render each node individually so a single broken diagram does not
 * prevent the rest from displaying.
 */
async function renderNodesIndividually(
  nodes: HTMLElement[],
  mermaid: MermaidModule,
): Promise<void> {
  for (const node of nodes) {
    try {
      node.removeAttribute('data-processed')
      await mermaid.default.run({ nodes: [node] })
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err)
      showMermaidError(node, errorMessage)
    }
  }
}

/**
 * Replace a failed Mermaid element with a styled error message.
 *
 * @param node - The `.mermaid` element that failed
 * @param message - Raw error message from Mermaid
 */
function showMermaidError(node: HTMLElement, message: string): void {
  const container = node.closest('.mermaid-container') ?? node.parentElement
  if (!container) return

  const errorEl = document.createElement('div')
  errorEl.className = 'mermaid-error'
  errorEl.innerHTML = `
    <span class="mermaid-error-icon">⚠</span>
    <span class="mermaid-error-text">Mermaid 语法错误：${escapeHtml(message)}</span>
  `

  container.replaceChild(errorEl, node)
}

/** Minimal HTML escaping for error messages. */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
