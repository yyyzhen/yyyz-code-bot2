<script setup lang="ts">
  import type { EditorState } from '@/types/editor'

  defineProps<{
    editorState: EditorState
  }>()
</script>

<template>
  <div class="editor-status-bar">
    <span class="status-item">
      第 {{ editorState.line }} 行，第 {{ editorState.column }} 列
    </span>
    <span class="status-divider" />
    <span class="status-item">
      {{ editorState.wordCount }} 词
    </span>
    <span class="status-divider" />
    <span class="status-item">
      {{ editorState.charCount }} 字符
    </span>
  </div>
</template>

<style scoped>
  .editor-status-bar {
    display: flex;
    align-items: center;
    gap: 0;
    height: var(--statusbar-height, 24px);
    padding: 0 12px;
    font-size: 12px;
    color: var(--color-text-secondary);
    background-color: var(--color-surface);
    border-top: 1px solid var(--color-border);
    flex-shrink: 0;
    user-select: none;
  }

  .status-item {
    white-space: nowrap;
  }

  .status-divider {
    width: 1px;
    height: 12px;
    background-color: var(--color-border);
    margin: 0 10px;
    flex-shrink: 0;
  }
</style>
