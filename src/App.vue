<script setup lang="ts">
  import { ref } from 'vue'
  import AppLayout from '@/components/layout/AppLayout.vue'
  import TheToolbar from '@/components/layout/TheToolbar.vue'
  import TheSidebar from '@/components/layout/TheSidebar.vue'

  const sidebarVisible = ref(true)
</script>

<template>
  <AppLayout :sidebar-visible="sidebarVisible">
    <template #toolbar>
      <TheToolbar />
    </template>

    <template #sidebar>
      <TheSidebar />
    </template>

    <template #editor>
      <div class="panel-placeholder editor-placeholder">
        <span class="i-lucide-file-edit placeholder-icon"></span>
        <p>编辑器区域（即将在 Phase 2 实现）</p>
      </div>
    </template>

    <template #preview>
      <div class="panel-placeholder preview-placeholder">
        <span class="i-lucide-eye placeholder-icon"></span>
        <p>预览区域（即将在 Phase 2 实现）</p>
      </div>
    </template>
  </AppLayout>
</template>

<style>
  /* Global styles are imported in main.ts */
  #app {
    height: 100vh;
    overflow: hidden;
  }

  .panel-placeholder {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    gap: 12px;
    color: var(--color-text-muted);
    font-size: 14px;
    background-color: var(--color-bg);
  }

  .placeholder-icon {
    font-size: 40px;
    opacity: 0.3;
  }
</style>
