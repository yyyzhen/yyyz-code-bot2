<script setup lang="ts">
  import { ref, watch, onMounted } from 'vue'
  import AppLayout from '@/components/layout/AppLayout.vue'
  import TheToolbar from '@/components/layout/TheToolbar.vue'
  import TheSidebar from '@/components/layout/TheSidebar.vue'
  import MarkdownEditor from '@/components/editor/MarkdownEditor.vue'
  import MarkdownPreview from '@/components/preview/MarkdownPreview.vue'
  import EditorStatusBar from '@/components/editor/EditorStatusBar.vue'
  import ConfirmDialog from '@/components/modals/ConfirmDialog.vue'
  import SettingsDialog from '@/components/modals/SettingsDialog.vue'
  import { useEditor } from '@/composables/useEditor'
  import { usePreview } from '@/composables/usePreview'
  import { useStorage } from '@/composables/useStorage'
  import { useFileManager } from '@/composables/useFileManager'
  import { useTheme } from '@/composables/useTheme'

  // Initialise theme (applies dark class immediately from stored preference)
  useTheme()

  const { preferences } = useStorage()
  const sidebarVisible = ref(preferences.sidebarVisible)

  const { content, editorState, onContentChange, onCursorChange, setDebouncedChangeHandler } = useEditor()
  const { renderedHtml, renderContent } = usePreview()
  const {
    files,
    activeFileId,
    loadFiles,
    createFile,
    openFile,
    renameFile,
    deleteFile,
    saveContent,
    getActiveContent,
  } = useFileManager()

  // Wire debounced preview rendering to the editor
  setDebouncedChangeHandler(renderContent)

  // --- Settings dialog ---
  const settingsVisible = ref(false)

  // --- Delete confirmation dialog ---
  const deleteDialogVisible = ref(false)
  const pendingDeleteId = ref<string | null>(null)

  function requestDeleteFile(id: string) {
    pendingDeleteId.value = id
    deleteDialogVisible.value = true
  }

  async function handleConfirmDelete() {
    if (pendingDeleteId.value) {
      await deleteFile(pendingDeleteId.value)
      pendingDeleteId.value = null
      // Update editor content to the new active file
      const newContent = getActiveContent()
      content.value = newContent
      renderContent(newContent)
    }
  }

  function handleCancelDelete() {
    pendingDeleteId.value = null
  }

  // --- File operations ---
  function handleSelectFile(id: string) {
    openFile(id)
    const newContent = getActiveContent()
    content.value = newContent
    renderContent(newContent)
  }

  async function handleCreateFile() {
    await createFile()
    const newContent = getActiveContent()
    content.value = newContent
    renderContent(newContent)
  }

  // Sync editor content to active file when activeFileId changes
  watch(activeFileId, () => {
    const newContent = getActiveContent()
    content.value = newContent
    renderContent(newContent)
  })

  // Auto-save content on change (1s debounce, respects autoSave preference)
  function handleContentChange(value: string) {
    onContentChange(value)
    if (preferences.autoSave) {
      saveContent(value)
    }
  }

  onMounted(async () => {
    await loadFiles()
    // After loading files, sync editor to active file
    const initialContent = getActiveContent()
    content.value = initialContent
    renderContent(initialContent)
  })
</script>

<template>
  <AppLayout :sidebar-visible="sidebarVisible">
    <template #toolbar>
      <TheToolbar>
        <template #settings>
          <button
            class="toolbar-icon-btn"
            type="button"
            aria-label="打开设置"
            title="设置"
            @click="settingsVisible = true"
          >
            <span
              class="i-lucide-settings"
              aria-hidden="true"
            ></span>
          </button>
        </template>
      </TheToolbar>
    </template>

    <template #sidebar>
      <TheSidebar
        :files="files"
        :active-file-id="activeFileId"
        :visible="sidebarVisible"
        @select="handleSelectFile"
        @create="handleCreateFile"
        @rename="(id, title) => renameFile(id, title)"
        @delete="requestDeleteFile"
      />
    </template>

    <template #editor>
      <div class="editor-area">
        <MarkdownEditor
          :model-value="content"
          :line-numbers="preferences.lineNumbers"
          :word-wrap="preferences.wordWrap"
          @update:model-value="handleContentChange"
          @cursor-change="onCursorChange"
        />
        <EditorStatusBar :editor-state="editorState" />
      </div>
    </template>

    <template #preview>
      <MarkdownPreview :html="renderedHtml" />
    </template>
  </AppLayout>

  <!-- Delete confirmation dialog -->
  <ConfirmDialog
    v-model:visible="deleteDialogVisible"
    title="删除文件"
    message="确定要删除这个文件吗？此操作不可撤销。"
    confirm-text="删除"
    cancel-text="取消"
    @confirm="handleConfirmDelete"
    @cancel="handleCancelDelete"
  />

  <!-- Settings dialog -->
  <SettingsDialog v-model:visible="settingsVisible" />
</template>

<style>
  /* Global styles are imported in main.ts */
  #app {
    height: 100vh;
    overflow: hidden;
  }

  .editor-area {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
  }

  .editor-area > .markdown-editor {
    flex: 1;
    overflow: hidden;
  }

  .toolbar-icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: none;
    background: transparent;
    border-radius: 6px;
    cursor: pointer;
    color: var(--color-text-secondary);
    font-size: 16px;
    transition:
      background-color 0.15s,
      color 0.15s;
  }

  .toolbar-icon-btn:hover {
    background-color: var(--color-hover);
    color: var(--color-text);
  }
</style>
