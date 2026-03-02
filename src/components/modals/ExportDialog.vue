<script setup lang="ts">
  import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue'

  const props = defineProps<{
    visible: boolean
    title: string
    isEmpty: boolean
  }>()

  const emit = defineEmits<{
    'update:visible': [value: boolean]
    exportHtml: []
    exportPdf: []
    exportMarkdown: []
  }>()

  const dialogRef = ref<HTMLElement | null>(null)
  let previouslyFocusedEl: HTMLElement | null = null

  type ExportFormat = 'html' | 'pdf' | 'markdown'
  const selectedFormat = ref<ExportFormat>('html')

  const formats: { value: ExportFormat; label: string; icon: string; ext: string; desc: string }[] = [
    {
      value: 'html',
      label: 'HTML 文件',
      icon: 'i-lucide-code',
      ext: '.html',
      desc: '包含所有样式的独立网页文件，可直接在浏览器中打开',
    },
    {
      value: 'pdf',
      label: 'PDF 文档',
      icon: 'i-lucide-file-text',
      ext: '.pdf',
      desc: '通过浏览器打印功能另存为 PDF，支持自定义页面设置',
    },
    {
      value: 'markdown',
      label: 'Markdown 源文件',
      icon: 'i-lucide-file-code',
      ext: '.md',
      desc: '导出原始 Markdown 文本，可在任何编辑器中打开',
    },
  ]

  function handleClose(): void {
    emit('update:visible', false)
  }

  function handleOverlayClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      handleClose()
    }
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (!props.visible) return
    if (event.key === 'Escape') {
      handleClose()
    }
  }

  function handleExport(): void {
    if (props.isEmpty) return

    if (selectedFormat.value === 'html') {
      emit('exportHtml')
    } else if (selectedFormat.value === 'pdf') {
      emit('exportPdf')
    } else {
      emit('exportMarkdown')
    }
    handleClose()
  }

  const selectedExtension = (): string => {
    return formats.find((f) => f.value === selectedFormat.value)?.ext ?? ''
  }

  // Move focus into dialog on open; restore on close
  watch(
    () => props.visible,
    async (visible) => {
      if (visible) {
        previouslyFocusedEl = document.activeElement as HTMLElement
        await nextTick()
        const firstFocusable = dialogRef.value?.querySelector<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        )
        firstFocusable?.focus()
      } else {
        previouslyFocusedEl?.focus()
        previouslyFocusedEl = null
      }
    },
  )

  onMounted(() => {
    document.addEventListener('keydown', handleKeydown)
  })

  onUnmounted(() => {
    document.removeEventListener('keydown', handleKeydown)
  })
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="visible"
        class="modal-overlay"
        role="dialog"
        aria-modal="true"
        aria-label="导出文档"
        @click="handleOverlayClick"
      >
        <div
          ref="dialogRef"
          class="modal-dialog"
        >
          <!-- Header -->
          <div class="modal-header">
            <h2 class="modal-title">导出文档</h2>
            <button
              class="close-btn"
              type="button"
              aria-label="关闭"
              @click="handleClose"
            >
              <span class="i-lucide-x" aria-hidden="true"></span>
            </button>
          </div>

          <!-- Body -->
          <div class="modal-body">
            <!-- Empty document warning -->
            <div
              v-if="isEmpty"
              class="empty-warning"
              role="alert"
            >
              <span class="i-lucide-alert-circle" aria-hidden="true"></span>
              文档内容为空，请先编写内容后再导出。
            </div>

            <!-- Format selection -->
            <div class="format-list">
              <label
                v-for="format in formats"
                :key="format.value"
                class="format-option"
                :class="{ 'is-selected': selectedFormat === format.value }"
              >
                <input
                  v-model="selectedFormat"
                  type="radio"
                  name="export-format"
                  :value="format.value"
                  class="format-radio"
                />
                <span
                  :class="format.icon"
                  class="format-icon"
                  aria-hidden="true"
                ></span>
                <span class="format-info">
                  <span class="format-label">{{ format.label }}</span>
                  <span class="format-desc">{{ format.desc }}</span>
                </span>
              </label>
            </div>

            <!-- Filename preview -->
            <div
              v-if="!isEmpty"
              class="filename-preview"
            >
              <span class="filename-label">文件名预览：</span>
              <span class="filename-value">{{ title || '未命名文档' }}{{ selectedExtension() }}</span>
            </div>
          </div>

          <!-- Footer -->
          <div class="modal-footer">
            <button
              class="btn btn-cancel"
              type="button"
              @click="handleClose"
            >
              取消
            </button>
            <button
              class="btn btn-primary"
              type="button"
              :disabled="isEmpty"
              @click="handleExport"
            >
              <span class="i-lucide-download" aria-hidden="true"></span>
              导出
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
  .modal-overlay {
    position: fixed;
    inset: 0;
    background-color: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
  }

  .modal-dialog {
    background-color: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: 8px;
    width: 480px;
    max-width: calc(100vw - 32px);
    box-shadow:
      0 4px 6px -1px rgba(0, 0, 0, 0.1),
      0 2px 4px -1px rgba(0, 0, 0, 0.06);
  }

  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px 20px;
    border-bottom: 1px solid var(--color-border);
  }

  .modal-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--color-text);
    margin: 0;
  }

  .close-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border: none;
    background: transparent;
    border-radius: 4px;
    cursor: pointer;
    color: var(--color-text-secondary);
    font-size: 16px;
    padding: 0;
    transition: background-color 0.15s, color 0.15s;
  }

  .close-btn:hover {
    background-color: var(--color-hover);
    color: var(--color-text);
  }

  .modal-body {
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .empty-warning {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 14px;
    background-color: rgba(251, 191, 36, 0.1);
    border: 1px solid rgba(251, 191, 36, 0.4);
    border-radius: 6px;
    font-size: 13px;
    color: #b45309;
  }

  .format-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .format-option {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 12px 14px;
    border: 1px solid var(--color-border);
    border-radius: 8px;
    cursor: pointer;
    transition: border-color 0.15s, background-color 0.15s;
  }

  .format-option:hover {
    border-color: var(--color-primary);
    background-color: var(--color-hover);
  }

  .format-option.is-selected {
    border-color: var(--color-primary);
    background-color: var(--color-active);
  }

  .format-radio {
    position: absolute;
    opacity: 0;
    width: 0;
    height: 0;
  }

  .format-icon {
    font-size: 20px;
    color: var(--color-primary);
    flex-shrink: 0;
    margin-top: 1px;
  }

  .format-info {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .format-label {
    font-size: 14px;
    font-weight: 500;
    color: var(--color-text);
  }

  .format-desc {
    font-size: 12px;
    color: var(--color-text-secondary);
    line-height: 1.4;
  }

  .filename-preview {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    background-color: var(--color-hover);
    border-radius: 6px;
    font-size: 13px;
  }

  .filename-label {
    color: var(--color-text-secondary);
    flex-shrink: 0;
  }

  .filename-value {
    color: var(--color-text);
    font-family: 'JetBrains Mono', Consolas, monospace;
    font-size: 12px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .modal-footer {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    padding: 14px 20px;
    border-top: 1px solid var(--color-border);
  }

  .btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 16px;
    border-radius: 6px;
    font-size: 14px;
    font-family: inherit;
    font-weight: 500;
    cursor: pointer;
    border: 1px solid transparent;
    transition: all 0.15s;
  }

  .btn-cancel {
    background: transparent;
    border-color: var(--color-border);
    color: var(--color-text-secondary);
  }

  .btn-cancel:hover {
    background-color: var(--color-hover);
    color: var(--color-text);
  }

  .btn-primary {
    background-color: var(--color-primary);
    color: #ffffff;
    border-color: var(--color-primary);
  }

  .btn-primary:hover:not(:disabled) {
    background-color: var(--color-primary-hover);
  }

  .btn-primary:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  /* Modal transition */
  .modal-enter-active,
  .modal-leave-active {
    transition: opacity 0.2s ease;
  }

  .modal-enter-from,
  .modal-leave-to {
    opacity: 0;
  }

  .modal-enter-from .modal-dialog,
  .modal-leave-to .modal-dialog {
    transform: scale(0.95);
  }
</style>
