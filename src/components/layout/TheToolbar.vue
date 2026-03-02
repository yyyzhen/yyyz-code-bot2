<script setup lang="ts">
  // Toolbar component - static placeholder for Phase 1
  // Full implementation in T-036
</script>

<template>
  <nav
    class="toolbar"
    role="toolbar"
    aria-label="主工具栏"
  >
    <!-- Left: logo and app name -->
    <div class="toolbar-left">
      <span
        class="app-icon i-lucide-file-text"
        aria-hidden="true"
      ></span>
      <h1 class="app-title">Markdown 编辑器</h1>
    </div>

    <!-- Center: edit actions placeholder -->
    <div class="toolbar-center">
      <slot name="actions" />
    </div>

    <!-- Right: export and settings placeholders -->
    <div class="toolbar-right">
      <slot name="export" />
      <slot name="settings" />
    </div>
  </nav>
</template>

<style scoped>
  .toolbar {
    display: flex;
    align-items: center;
    height: 100%;
    padding: 0 12px;
    gap: 8px;
  }

  .toolbar-left {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }

  .app-icon {
    font-size: 20px;
    color: var(--color-primary);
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
    gap: 4px;
    justify-content: center;
  }

  .toolbar-right {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
  }
</style>
