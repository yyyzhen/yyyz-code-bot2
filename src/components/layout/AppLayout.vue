<script setup lang="ts">
  import { ref } from 'vue'
  import ResizeHandle from './ResizeHandle.vue'
  import { MIN_EDITOR_RATIO, MAX_EDITOR_RATIO } from '@/constants/defaults'

  const props = defineProps<{
    sidebarVisible?: boolean
  }>()

  // Editor panel width ratio (default 50%)
  const editorRatio = ref(0.5)
  const splitPanelRef = ref<HTMLElement | null>(null)

  function handleResize(ratio: number) {
    editorRatio.value = Math.min(MAX_EDITOR_RATIO, Math.max(MIN_EDITOR_RATIO, ratio))
  }
</script>

<template>
  <div class="app-layout">
    <!-- Top toolbar -->
    <header class="toolbar-area">
      <slot name="toolbar" />
    </header>

    <div class="main-area">
      <!-- Left sidebar -->
      <aside
        v-if="props.sidebarVisible !== false"
        class="sidebar-area"
      >
        <slot name="sidebar" />
      </aside>

      <!-- Split panel: editor + preview -->
      <div
        ref="splitPanelRef"
        class="split-panel"
      >
        <!-- Editor panel -->
        <div
          class="editor-panel"
          :style="{ width: `${editorRatio * 100}%` }"
        >
          <slot name="editor" />
        </div>

        <!-- Resize handle -->
        <ResizeHandle
          :container-ref="splitPanelRef"
          @resize="handleResize"
        />

        <!-- Preview panel -->
        <div
          class="preview-panel"
          :style="{ width: `${(1 - editorRatio) * 100}%` }"
        >
          <slot name="preview" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
  .app-layout {
    display: flex;
    flex-direction: column;
    height: 100vh;
    overflow: hidden;
    background-color: var(--color-bg);
    color: var(--color-text);
  }

  .toolbar-area {
    flex-shrink: 0;
    height: var(--toolbar-height);
    border-bottom: 1px solid var(--color-border);
    background-color: var(--color-surface);
  }

  .main-area {
    display: flex;
    flex: 1;
    overflow: hidden;
  }

  .sidebar-area {
    flex-shrink: 0;
    width: var(--sidebar-width);
    border-right: 1px solid var(--color-border);
    background-color: var(--color-surface);
    overflow: hidden;
  }

  .split-panel {
    display: flex;
    flex: 1;
    overflow: hidden;
  }

  .editor-panel,
  .preview-panel {
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
</style>
