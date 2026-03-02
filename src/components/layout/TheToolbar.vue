<script setup lang="ts">
  import IconButton from '@/components/common/IconButton.vue'

  defineProps<{
    /** Current file title to display in the centre */
    fileTitle?: string
    /** Whether sidebar is currently visible (controls toggle button active state) */
    sidebarVisible?: boolean
  }>()

  const emit = defineEmits<{
    toggleSidebar: []
    openExport: []
    openSettings: []
  }>()
</script>

<template>
  <nav
    class="toolbar"
    role="toolbar"
    aria-label="主工具栏"
  >
    <!-- Left: app name + sidebar toggle -->
    <div class="toolbar-left">
      <IconButton
        icon="i-lucide-panel-left"
        :tooltip="sidebarVisible ? '折叠侧边栏' : '展开侧边栏'"
        :active="sidebarVisible"
        @click="emit('toggleSidebar')"
      />
      <span
        class="app-icon i-lucide-file-text"
        aria-hidden="true"
      ></span>
      <h1 class="app-title">Markdown 编辑器</h1>
    </div>

    <!-- Centre: current file name -->
    <div class="toolbar-center">
      <span
        v-if="fileTitle"
        class="file-title"
        :title="fileTitle"
      >{{ fileTitle }}</span>
    </div>

    <!-- Right: export + settings -->
    <div class="toolbar-right">
      <IconButton
        icon="i-lucide-download"
        tooltip="导出文档"
        aria-label="导出文档"
        @click="emit('openExport')"
      />
      <IconButton
        icon="i-lucide-settings"
        tooltip="设置"
        aria-label="打开设置"
        @click="emit('openSettings')"
      />
    </div>
  </nav>
</template>

<style scoped>
  .toolbar {
    display: flex;
    align-items: center;
    height: 100%;
    padding: 0 8px;
    gap: 4px;
  }

  .toolbar-left {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }

  .app-icon {
    font-size: 18px;
    color: var(--color-primary);
    flex-shrink: 0;
  }

  .app-title {
    font-size: 15px;
    font-weight: 600;
    color: var(--color-text);
    margin: 0;
    white-space: nowrap;
  }

  .toolbar-center {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    padding: 0 12px;
  }

  .file-title {
    font-size: 13px;
    color: var(--color-text-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 300px;
  }

  .toolbar-right {
    display: flex;
    align-items: center;
    gap: 2px;
    flex-shrink: 0;
  }
</style>
