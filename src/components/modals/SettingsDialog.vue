<script setup lang="ts">
  import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
  import { useTheme } from '@/composables/useTheme'
  import { useStorage } from '@/composables/useStorage'
  import type { UserPreferences } from '@/types/preferences'

  const props = defineProps<{
    visible: boolean
  }>()

  const emit = defineEmits<{
    'update:visible': [value: boolean]
  }>()

  const dialogRef = ref<HTMLElement | null>(null)
  let previouslyFocusedEl: HTMLElement | null = null

  const { theme, setTheme } = useTheme()
  const { preferences, updatePreference } = useStorage()

  type ThemeMode = UserPreferences['theme']

  const themeOptions: { value: ThemeMode; label: string }[] = [
    { value: 'light', label: '亮色' },
    { value: 'dark', label: '暗色' },
    { value: 'system', label: '跟随系统' },
  ]

  function handleClose() {
    emit('update:visible', false)
  }

  function handleOverlayClick(event: MouseEvent) {
    if (event.target === event.currentTarget) {
      handleClose()
    }
  }

  function handleKeydown(event: KeyboardEvent) {
    if (!props.visible) return
    if (event.key === 'Escape') {
      handleClose()
    }
  }

  function handleThemeChange(mode: ThemeMode) {
    setTheme(mode)
    updatePreference('theme', mode)
  }

  function handleAutoSaveChange(event: Event) {
    const target = event.target as HTMLInputElement
    updatePreference('autoSave', target.checked)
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
        aria-label="设置"
        @click="handleOverlayClick"
      >
        <div
          ref="dialogRef"
          class="modal-dialog"
        >
          <div class="modal-header">
            <h2 class="modal-title">设置</h2>
            <button
              class="close-btn"
              type="button"
              aria-label="关闭设置"
              @click="handleClose"
            >
              <span
                class="i-lucide-x"
                aria-hidden="true"
              ></span>
            </button>
          </div>

          <div class="modal-body">
            <!-- Theme setting -->
            <div class="setting-group">
              <label class="setting-label">外观主题</label>
              <div class="theme-options">
                <button
                  v-for="option in themeOptions"
                  :key="option.value"
                  class="theme-btn"
                  :class="{ 'is-active': theme === option.value }"
                  type="button"
                  @click="handleThemeChange(option.value)"
                >
                  {{ option.label }}
                </button>
              </div>
            </div>

            <!-- Auto-save setting -->
            <div class="setting-group">
              <label class="setting-label">自动保存</label>
              <div class="setting-row">
                <span class="setting-desc">编辑内容后 1 秒自动保存</span>
                <label class="toggle">
                  <input
                    type="checkbox"
                    class="toggle-input"
                    :checked="preferences.autoSave"
                    @change="handleAutoSaveChange"
                  />
                  <span class="toggle-slider"></span>
                </label>
              </div>
            </div>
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
    width: 400px;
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
  }

  .close-btn:hover {
    background-color: var(--color-hover);
    color: var(--color-text);
  }

  .modal-body {
    padding: 16px 20px 20px;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .setting-group {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .setting-label {
    font-size: 13px;
    font-weight: 600;
    color: var(--color-text-secondary);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .theme-options {
    display: flex;
    gap: 8px;
  }

  .theme-btn {
    flex: 1;
    padding: 8px 12px;
    border: 1px solid var(--color-border);
    border-radius: 6px;
    background: transparent;
    color: var(--color-text-secondary);
    font-size: 13px;
    font-family: inherit;
    cursor: pointer;
    transition: all 0.15s;
  }

  .theme-btn:hover {
    border-color: var(--color-primary);
    color: var(--color-primary);
  }

  .theme-btn.is-active {
    background-color: var(--color-active);
    border-color: var(--color-primary);
    color: var(--color-primary);
    font-weight: 500;
  }

  .setting-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .setting-desc {
    font-size: 13px;
    color: var(--color-text-secondary);
  }

  /* Toggle switch */
  .toggle {
    position: relative;
    display: inline-flex;
    cursor: pointer;
    flex-shrink: 0;
  }

  .toggle-input {
    opacity: 0;
    width: 0;
    height: 0;
    position: absolute;
  }

  .toggle-slider {
    width: 36px;
    height: 20px;
    background-color: var(--color-border);
    border-radius: 10px;
    transition: background-color 0.2s;
    position: relative;
  }

  .toggle-slider::after {
    content: '';
    position: absolute;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background-color: white;
    top: 2px;
    left: 2px;
    transition: transform 0.2s;
  }

  .toggle-input:checked + .toggle-slider {
    background-color: var(--color-primary);
  }

  .toggle-input:checked + .toggle-slider::after {
    transform: translateX(16px);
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
