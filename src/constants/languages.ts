/**
 * List of highlight.js languages to register on demand.
 * Only commonly used languages are included to keep bundle size small.
 */
export const HIGHLIGHT_LANGUAGES = [
  'javascript',
  'typescript',
  'python',
  'java',
  'c',
  'cpp',
  'csharp',
  'go',
  'rust',
  'bash',
  'shell',
  'html',
  'css',
  'json',
  'yaml',
  'xml',
  'sql',
  'markdown',
  'php',
  'ruby',
] as const

export type HighlightLanguage = (typeof HIGHLIGHT_LANGUAGES)[number]
