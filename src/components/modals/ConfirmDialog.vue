<script setup lang="ts">
  import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue'

  const props = withDefaults(
    defineProps<{
      visible: boolean
      title?: string
      message?: string
      confirmText?: string
      cancelText?: string
    }>(),
    {
      title: '确认操作',
      message: '确定要执行此操作吗？',
      confirmText: '确定',
      cancelText: '取消',
    },
  )

  const emit = defineEmits<{
    confirm: []
    cancel: []
    'update:visible': [value: boolean]
  }>()

  const dialogRef = ref<HTMLElement | null>(null)
  // Remember which element had focus before the dialog opened
  let previouslyFocusedEl: HTMLElement | null = null

  function handleConfirm() {
    emit('confirm')
    emit('update:visible', false)
  }

  function handleCancel() {
    emit('cancel')
    emit('update:visible', false)
  }

  function handleOverlayClick(event: MouseEvent) {
    if (event.target === event.currentTarget) {
      handleCancel()
    }
  }

  function handleKeydown(event: KeyboardEvent) {
    if (!props.visible) return
    if (event.key === 'Escape') {
      handleCancel()
    }
  }

  // Move focus into dialog when opened; restore on close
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
        :aria-label="title"
        @click="handleOverlayClick"
      >
        <div
          ref="dialogRef"
          class="modal-dialog"
        >
          <div class="modal-header">
            <h2 class="modal-title">{{ title }}</h2>
          </div>

          <div class="modal-body">
            <p class="modal-message">{{ message }}</p>
          </div>

          <div class="modal-footer">
            <button
              class="btn btn-cancel"
              type="button"
              @click="handleCancel"
            >
              {{ cancelText }}
            </button>
            <button
              class="btn btn-confirm"
              type="button"
              @click="handleConfirm"
            >
              {{ confirmText }}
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
    width: 360px;
    max-width: calc(100vw - 32px);
    box-shadow:
      0 4px 6px -1px rgba(0, 0, 0, 0.1),
      0 2px 4px -1px rgba(0, 0, 0, 0.06);
  }

  .modal-header {
    padding: 16px 20px 0;
  }

  .modal-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--color-text);
    margin: 0;
  }

  .modal-body {
    padding: 12px 20px 16px;
  }

  .modal-message {
    font-size: 14px;
    color: var(--color-text-secondary);
    line-height: 1.5;
    margin: 0;
  }

  .modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    padding: 0 20px 16px;
  }

  .btn {
    padding: 6px 16px;
    border-radius: 6px;
    border: none;
    font-size: 14px;
    font-family: inherit;
    cursor: pointer;
    transition: background-color 0.15s;
  }

  .btn-cancel {
    background-color: var(--color-hover);
    color: var(--color-text-secondary);
    border: 1px solid var(--color-border);
  }

  .btn-cancel:hover {
    background-color: var(--color-border);
  }

  .btn-confirm {
    background-color: #ef4444;
    color: #ffffff;
  }

  .btn-confirm:hover {
    background-color: #dc2626;
  }

  /* Modal transition */
  .modal-enter-active,
  .modal-leave-active {
    transition:
      opacity 0.2s ease,
      transform 0.2s ease;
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
