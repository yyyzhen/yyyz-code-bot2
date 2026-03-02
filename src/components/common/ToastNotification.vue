<script setup lang="ts">
  import { ref } from 'vue'

  export interface ToastItem {
    id: number
    message: string
    type: 'error' | 'warning' | 'info'
  }

  const toasts = ref<ToastItem[]>([])
  let nextId = 0

  /**
   * Show a toast notification.
   *
   * @param message - Text to display
   * @param type - Visual style: 'error' | 'warning' | 'info'
   * @param duration - Auto-dismiss after N milliseconds (default 4000)
   */
  function show(message: string, type: ToastItem['type'] = 'error', duration = 4000): void {
    const id = ++nextId
    toasts.value.push({ id, message, type })
    setTimeout(() => dismiss(id), duration)
  }

  function dismiss(id: number): void {
    const idx = toasts.value.findIndex((t) => t.id === id)
    if (idx !== -1) {
      toasts.value.splice(idx, 1)
    }
  }

  defineExpose({ show })
</script>

<template>
  <Teleport to="body">
    <div
      class="toast-container"
      aria-live="assertive"
      aria-atomic="false"
      role="status"
    >
      <TransitionGroup name="toast">
        <div
          v-for="toast in toasts"
          :key="toast.id"
          class="toast"
          :class="`toast--${toast.type}`"
          role="alert"
          @click="dismiss(toast.id)"
        >
          <span
            class="toast-icon"
            :class="{
              'i-lucide-alert-circle': toast.type === 'error',
              'i-lucide-alert-triangle': toast.type === 'warning',
              'i-lucide-info': toast.type === 'info',
            }"
            aria-hidden="true"
          ></span>
          <span class="toast-message">{{ toast.message }}</span>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
  .toast-container {
    position: fixed;
    bottom: 24px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    z-index: 9999;
    pointer-events: none;
  }

  .toast {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 16px;
    border-radius: 8px;
    font-size: 13px;
    font-weight: 500;
    max-width: 420px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    cursor: pointer;
    pointer-events: all;
    user-select: none;
  }

  .toast--error {
    background-color: #fef2f2;
    border: 1px solid #fca5a5;
    color: #dc2626;
  }

  .toast--warning {
    background-color: #fffbeb;
    border: 1px solid #fcd34d;
    color: #b45309;
  }

  .toast--info {
    background-color: #eff6ff;
    border: 1px solid #93c5fd;
    color: #1d4ed8;
  }

  .toast-icon {
    font-size: 16px;
    flex-shrink: 0;
  }

  .toast-message {
    line-height: 1.4;
  }

  /* Toast transition */
  .toast-enter-active,
  .toast-leave-active {
    transition:
      opacity 0.25s ease,
      transform 0.25s ease;
  }

  .toast-enter-from {
    opacity: 0;
    transform: translateY(12px);
  }

  .toast-leave-to {
    opacity: 0;
    transform: translateY(12px);
  }
</style>
