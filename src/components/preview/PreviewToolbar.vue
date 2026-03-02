<script setup lang="ts">
  import IconButton from '@/components/common/IconButton.vue'

  const emit = defineEmits<{
    exportHtml: []
    exportPdf: []
    exportMarkdown: []
  }>()
</script>

<template>
  <div
    class="preview-toolbar"
    role="toolbar"
    aria-label="预览工具栏"
  >
    <!-- Export actions -->
    <div class="preview-toolbar-group">
      <IconButton
        icon="i-lucide-code"
        tooltip="导出 HTML"
        @click="emit('exportHtml')"
      />
      <IconButton
        icon="i-lucide-printer"
        tooltip="导出 PDF"
        @click="emit('exportPdf')"
      />
      <IconButton
        icon="i-lucide-file-down"
        tooltip="导出 Markdown"
        @click="emit('exportMarkdown')"
      />
    </div>

    <!-- Scroll sync placeholder (Phase 5) -->
    <div class="preview-toolbar-group">
      <IconButton
        icon="i-lucide-link"
        tooltip="滚动同步（即将推出）"
        :disabled="true"
      />
    </div>
  </div>
</template>

<style scoped>
  .preview-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 36px;
    padding: 0 8px;
    border-bottom: 1px solid var(--color-border);
    background-color: var(--color-surface);
    flex-shrink: 0;
  }

  .preview-toolbar-group {
    display: flex;
    align-items: center;
    gap: 2px;
  }
</style>
