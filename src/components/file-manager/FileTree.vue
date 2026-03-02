<script setup lang="ts">
  import type { MarkdownDocument } from '@/types/document'
  import FileItem from './FileItem.vue'

  defineProps<{
    files: readonly MarkdownDocument[]
    activeId: string | null
  }>()

  const emit = defineEmits<{
    select: [id: string]
    create: []
    rename: [id: string, title: string]
    delete: [id: string]
  }>()
</script>

<template>
  <div class="file-tree">
    <!-- New file button -->
    <div class="file-tree-header">
      <button
        class="new-file-btn"
        type="button"
        aria-label="新建文件"
        @click="emit('create')"
      >
        <span
          class="i-lucide-plus"
          aria-hidden="true"
        ></span>
        <span>新建文件</span>
      </button>
    </div>

    <!-- File list -->
    <div
      class="file-list"
      role="listbox"
      aria-label="文件列表"
      aria-multiselectable="false"
    >
      <template v-if="files.length > 0">
        <FileItem
          v-for="file in files"
          :key="file.id"
          :file="file"
          :active="file.id === activeId"
          @select="emit('select', file.id)"
          @rename="(title) => emit('rename', file.id, title)"
          @delete="emit('delete', file.id)"
        />
      </template>

      <!-- Empty state -->
      <div
        v-else
        class="empty-state"
      >
        暂无文件，点击上方按钮新建
      </div>
    </div>
  </div>
</template>

<style scoped>
  .file-tree {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
  }

  .file-tree-header {
    padding: 8px;
    flex-shrink: 0;
  }

  .new-file-btn {
    display: flex;
    align-items: center;
    gap: 6px;
    width: 100%;
    padding: 6px 8px;
    border: 1px dashed var(--color-border);
    background: transparent;
    border-radius: 6px;
    cursor: pointer;
    color: var(--color-text-secondary);
    font-size: 13px;
    font-family: inherit;
    transition: all 0.15s;
  }

  .new-file-btn:hover {
    background-color: var(--color-hover);
    border-color: var(--color-primary);
    color: var(--color-primary);
  }

  .new-file-btn .i-lucide-plus {
    font-size: 14px;
    flex-shrink: 0;
  }

  .file-list {
    flex: 1;
    overflow-y: auto;
    padding: 4px 0;
  }

  .empty-state {
    padding: 24px 16px;
    text-align: center;
    font-size: 12px;
    color: var(--color-text-muted);
    line-height: 1.6;
  }
</style>
