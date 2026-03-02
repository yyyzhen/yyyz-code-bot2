<script setup lang="ts">
  import { ref, watch, onMounted, onUnmounted } from 'vue'
  import { EditorView, keymap, lineNumbers as lineNumbersExtension } from '@codemirror/view'
  import { EditorState } from '@codemirror/state'
  import { defaultKeymap, history, historyKeymap } from '@codemirror/commands'
  import { markdown } from '@codemirror/lang-markdown'
  import { syntaxHighlighting, defaultHighlightStyle } from '@codemirror/language'

  const props = withDefaults(
    defineProps<{
      modelValue: string
      lineNumbers?: boolean
      wordWrap?: boolean
    }>(),
    {
      lineNumbers: true,
      wordWrap: true,
    },
  )

  const emit = defineEmits<{
    'update:modelValue': [value: string]
    'cursor-change': [line: number, col: number]
    scroll: [scrollEl: HTMLElement]
  }>()

  const editorContainer = ref<HTMLElement | null>(null)
  let editorView: EditorView | null = null
  // Flag to suppress the update listener while we programmatically set content
  let isExternalUpdate = false

  function buildExtensions() {
    const extensions = [
      markdown(),
      syntaxHighlighting(defaultHighlightStyle),
      history(),
      keymap.of([...defaultKeymap, ...historyKeymap]),
      EditorView.updateListener.of((update) => {
        if (update.docChanged && !isExternalUpdate) {
          const value = update.state.doc.toString()
          emit('update:modelValue', value)
        }
        if (update.selectionSet || update.docChanged) {
          const pos = update.state.selection.main.head
          const line = update.state.doc.lineAt(pos)
          emit('cursor-change', line.number, pos - line.from + 1)
        }
      }),
      EditorView.theme({
        '&': {
          height: '100%',
          fontSize: '14px',
          fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', Consolas, monospace",
        },
        '.cm-content': {
          padding: '12px 16px',
          minHeight: '100%',
          caretColor: '#4a6cf7',
        },
        '.cm-focused': { outline: 'none' },
        '.cm-line': { lineHeight: '1.6' },
        '.cm-gutters': {
          backgroundColor: '#f8f9fa',
          borderRight: '1px solid #e1e4e8',
          color: '#9ca3af',
          minWidth: '48px',
        },
        '.cm-lineNumbers .cm-gutterElement': {
          padding: '0 12px 0 8px',
          minWidth: '40px',
          textAlign: 'right',
        },
        '.cm-cursor': { borderLeftColor: '#4a6cf7' },
        '.cm-selectionBackground': { backgroundColor: 'rgba(74, 108, 247, 0.15)' },
        '&.cm-focused .cm-selectionBackground': { backgroundColor: 'rgba(74, 108, 247, 0.2)' },
        '.cm-scroller': { overflow: 'auto' },
      }),
    ]

    if (props.lineNumbers) {
      extensions.push(lineNumbersExtension())
    }

    if (props.wordWrap) {
      extensions.push(EditorView.lineWrapping)
    }

    return extensions
  }

  onMounted(() => {
    if (!editorContainer.value) return

    const state = EditorState.create({
      doc: props.modelValue,
      extensions: buildExtensions(),
    })

    editorView = new EditorView({
      state,
      parent: editorContainer.value,
    })

    // Emit scroll events from the CodeMirror scroller element
    const scroller = editorContainer.value.querySelector('.cm-scroller')
    if (scroller) {
      scroller.addEventListener('scroll', () => {
        emit('scroll', scroller as HTMLElement)
      })
    }
  })

  onUnmounted(() => {
    editorView?.destroy()
    editorView = null
  })

  /** Expose the CodeMirror scroller element so the parent can sync scroll. */
  function getScrollerEl(): HTMLElement | null {
    if (!editorContainer.value) return null
    return editorContainer.value.querySelector('.cm-scroller') as HTMLElement | null
  }

  defineExpose({ getScrollerEl })

  // Sync external modelValue changes into the editor without triggering update:modelValue
  watch(
    () => props.modelValue,
    (newValue) => {
      if (!editorView) return
      const currentDoc = editorView.state.doc.toString()
      if (newValue === currentDoc) return

      isExternalUpdate = true
      editorView.dispatch({
        changes: {
          from: 0,
          to: currentDoc.length,
          insert: newValue,
        },
      })
      isExternalUpdate = false
    },
  )
</script>

<template>
  <div
    ref="editorContainer"
    class="markdown-editor"
  />
</template>

<style scoped>
  .markdown-editor {
    height: 100%;
    overflow: hidden;
    background-color: var(--color-surface);
  }

  /* Ensure CodeMirror editor fills the container */
  .markdown-editor :deep(.cm-editor) {
    height: 100%;
  }

  .markdown-editor :deep(.cm-scroller) {
    height: 100%;
    overflow: auto;
  }
</style>
