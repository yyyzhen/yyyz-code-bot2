import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import UnoCSS from 'unocss/vite'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  // Relative base path for compatibility with any deployment sub-path
  base: './',

  plugins: [vue(), UnoCSS()],

  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },

  build: {
    // Raise the warning limit — mermaid alone is ~2.4 MB (unminified), which cannot be split further
    chunkSizeWarningLimit: 2600,

    rollupOptions: {
      output: {
        manualChunks(id) {
          // Mermaid gets its own chunk because it is lazy-loaded at runtime
          if (id.includes('node_modules/mermaid') || id.includes('node_modules/d3')) {
            return 'vendor-mermaid'
          }

          // CodeMirror editor packages
          if (
            id.includes('node_modules/@codemirror') ||
            id.includes('node_modules/@lezer')
          ) {
            return 'vendor-codemirror'
          }

          // Markdown rendering: markdown-it + highlight.js
          if (
            id.includes('node_modules/markdown-it') ||
            id.includes('node_modules/highlight.js') ||
            id.includes('node_modules/mdurl') ||
            id.includes('node_modules/linkify-it') ||
            id.includes('node_modules/uc.micro') ||
            id.includes('node_modules/punycode') ||
            id.includes('node_modules/entities')
          ) {
            return 'vendor-markdown'
          }
        },
      },
    },
  },
})
