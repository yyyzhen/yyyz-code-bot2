<script setup lang="ts">
  import { ref } from 'vue'

  const isCollapsed = ref(false)

  function toggleCollapse() {
    isCollapsed.value = !isCollapsed.value
  }
</script>

<template>
  <aside
    class="sidebar"
    :class="{ 'is-collapsed': isCollapsed }"
    aria-label="文件管理侧边栏"
  >
    <!-- Sidebar header -->
    <div class="sidebar-header">
      <template v-if="!isCollapsed">
        <span class="sidebar-title">文件列表</span>
        <button
          class="icon-btn"
          aria-label="新建文件"
          title="新建文件"
        >
          <span class="i-lucide-plus"></span>
        </button>
      </template>
      <button
        class="icon-btn collapse-btn"
        :aria-label="isCollapsed ? '展开侧边栏' : '收起侧边栏'"
        :title="isCollapsed ? '展开侧边栏' : '收起侧边栏'"
        @click="toggleCollapse"
      >
        <span :class="isCollapsed ? 'i-lucide-panel-left-open' : 'i-lucide-panel-left-close'"></span>
      </button>
    </div>

    <!-- File list area (placeholder for Phase 1) -->
    <div
      v-if="!isCollapsed"
      class="sidebar-content"
    >
      <slot>
        <div class="empty-hint">暂无文件</div>
      </slot>
    </div>
  </aside>
</template>

<style scoped>
  .sidebar {
    display: flex;
    flex-direction: column;
    height: 100%;
    width: var(--sidebar-width);
    overflow: hidden;
    transition: width 0.2s ease;
  }

  .sidebar.is-collapsed {
    width: 40px;
  }

  .sidebar-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px;
    border-bottom: 1px solid var(--color-border);
    flex-shrink: 0;
    gap: 4px;
    min-height: 40px;
  }

  .sidebar-title {
    font-size: 13px;
    font-weight: 600;
    color: var(--color-text-secondary);
    flex: 1;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .sidebar-content {
    flex: 1;
    overflow-y: auto;
    padding: 4px 0;
  }

  .icon-btn {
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
    flex-shrink: 0;
    font-size: 16px;
  }

  .icon-btn:hover {
    background-color: var(--color-hover);
    color: var(--color-text);
  }

  .empty-hint {
    padding: 16px;
    text-align: center;
    font-size: 13px;
    color: var(--color-text-muted);
  }
</style>
