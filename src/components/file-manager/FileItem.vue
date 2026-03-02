<script setup lang="ts">
  import { ref, nextTick } from 'vue'
  import type { MarkdownDocument } from '@/types/document'

  const props = defineProps<{
    file: MarkdownDocument
    active: boolean
  }>()

  const emit = defineEmits<{
    select: []
    rename: [newTitle: string]
    delete: []
  }>()

  const isEditing = ref(false)
  const editTitle = ref('')
  const inputRef = ref<HTMLInputElement | null>(null)

  /** Format a Date to a relative time string in Chinese. */
  function formatRelativeTime(date: Date): string {
    const now = Date.now()
    const diff = now - new Date(date).getTime()
    const seconds = Math.floor(diff / 1000)

    if (seconds < 60) return '刚刚'
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes} 分钟前`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours} 小时前`
    const days = Math.floor(hours / 24)
    if (days < 30) return `${days} 天前`
    const months = Math.floor(days / 30)
    if (months < 12) return `${months} 个月前`
    return `${Math.floor(months / 12)} 年前`
  }

  function startEditing() {
    editTitle.value = props.file.title
    isEditing.value = true
    nextTick(() => {
      inputRef.value?.select()
    })
  }

  function confirmRename() {
    const trimmed = editTitle.value.trim()
    if (trimmed && trimmed !== props.file.title) {
      emit('rename', trimmed)
    }
    isEditing.value = false
  }

  function cancelRename() {
    isEditing.value = false
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter') {
      confirmRename()
    } else if (event.key === 'Escape') {
      cancelRename()
    }
  }

  function handleDeleteClick(event: MouseEvent) {
    event.stopPropagation()
    emit('delete')
  }
</script>

<template>
  <div
    class="file-item"
    :class="{ 'is-active': active }"
    role="option"
    :aria-selected="active"
    :tabindex="active ? 0 : -1"
    @click="emit('select')"
  >
    <div class="file-item-body">
      <!-- Inline rename input -->
      <input
        v-if="isEditing"
        ref="inputRef"
        v-model="editTitle"
        class="rename-input"
        type="text"
        maxlength="100"
        @blur="confirmRename"
        @keydown="handleKeydown"
        @click.stop
      />

      <!-- Display mode -->
      <template v-else>
        <span
          class="file-title"
          @dblclick.stop="startEditing"
        >{{ file.title }}</span>
        <span class="file-time">{{ formatRelativeTime(file.updatedAt) }}</span>
      </template>
    </div>

    <!-- Delete button (visible on hover) -->
    <button
      v-if="!isEditing"
      class="delete-btn"
      aria-label="删除文件"
      title="删除文件"
      type="button"
      @click="handleDeleteClick"
    >
      <span
        class="i-lucide-trash-2"
        aria-hidden="true"
      ></span>
    </button>
  </div>
</template>

<style scoped>
  .file-item {
    display: flex;
    align-items: center;
    padding: 6px 8px;
    border-radius: 4px;
    margin: 0 4px;
    cursor: pointer;
    position: relative;
    gap: 4px;
    min-height: 48px;
  }

  .file-item:hover {
    background-color: var(--color-hover);
  }

  .file-item.is-active {
    background-color: var(--color-active);
  }

  .file-item.is-active .file-title {
    color: var(--color-primary);
    font-weight: 500;
  }

  .file-item-body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .file-title {
    font-size: 13px;
    color: var(--color-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: 1.4;
  }

  .file-time {
    font-size: 11px;
    color: var(--color-text-muted);
    white-space: nowrap;
  }

  .rename-input {
    width: 100%;
    font-size: 13px;
    color: var(--color-text);
    background-color: var(--color-surface);
    border: 1px solid var(--color-primary);
    border-radius: 3px;
    padding: 2px 4px;
    outline: none;
    font-family: inherit;
  }

  .delete-btn {
    display: none;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    border: none;
    background: transparent;
    border-radius: 3px;
    cursor: pointer;
    color: var(--color-text-muted);
    font-size: 14px;
    flex-shrink: 0;
    padding: 0;
  }

  .file-item:hover .delete-btn {
    display: flex;
  }

  .delete-btn:hover {
    background-color: rgba(239, 68, 68, 0.1);
    color: #ef4444;
  }
</style>
