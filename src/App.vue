<script setup lang="ts">
  import { ref, computed, watch, onMounted } from 'vue'
  import AppLayout from '@/components/layout/AppLayout.vue'
  import TheToolbar from '@/components/layout/TheToolbar.vue'
  import TheSidebar from '@/components/layout/TheSidebar.vue'
  import MarkdownEditor from '@/components/editor/MarkdownEditor.vue'
  import MarkdownPreview from '@/components/preview/MarkdownPreview.vue'
  import PreviewToolbar from '@/components/preview/PreviewToolbar.vue'
  import EditorStatusBar from '@/components/editor/EditorStatusBar.vue'
  import ConfirmDialog from '@/components/modals/ConfirmDialog.vue'
  import SettingsDialog from '@/components/modals/SettingsDialog.vue'
  import ExportDialog from '@/components/modals/ExportDialog.vue'
  import ImageLightbox from '@/components/preview/ImageLightbox.vue'
  import ToastNotification from '@/components/common/ToastNotification.vue'
  import { useEditor } from '@/composables/useEditor'
  import { usePreview } from '@/composables/usePreview'
  import { useStorage } from '@/composables/useStorage'
  import { useFileManager } from '@/composables/useFileManager'
  import { useTheme } from '@/composables/useTheme'
  import { useExport } from '@/composables/useExport'
  import { useSyncScroll } from '@/composables/useSyncScroll'
  import { registerToast } from '@/composables/useFileManager'

  // Initialise theme (applies dark class immediately from stored preference)
  useTheme()

  const { preferences, updatePreference } = useStorage()
  const sidebarVisible = ref(preferences.sidebarVisible)

  // --- Scroll sync ---
  const editorRef = ref<InstanceType<typeof MarkdownEditor> | null>(null)
  const previewRef = ref<InstanceType<typeof MarkdownPreview> | null>(null)
  const { enabled: syncScrollEnabled, onEditorScroll, onPreviewScroll } = useSyncScroll()
  // Initialise from persisted preference
  syncScrollEnabled.value = preferences.syncScroll

  function handleToggleSyncScroll(): void {
    syncScrollEnabled.value = !syncScrollEnabled.value
    updatePreference('syncScroll', syncScrollEnabled.value)
  }

  function handleEditorScroll(scrollEl: HTMLElement): void {
    const previewEl = previewRef.value?.getScrollerEl()
    if (previewEl) {
      onEditorScroll(scrollEl, previewEl)
    }
  }

  function handlePreviewScroll(scrollEl: HTMLElement): void {
    const editorEl = editorRef.value?.getScrollerEl()
    if (editorEl) {
      onPreviewScroll(scrollEl, editorEl)
    }
  }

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

  // --- Active file title ---
  const activeFileTitle = computed(() => {
    return files.value.find((f) => f.id === activeFileId.value)?.title ?? ''
  })

  // --- Sidebar toggle ---
  function toggleSidebar(): void {
    sidebarVisible.value = !sidebarVisible.value
  }

  // --- Settings dialog ---
  const settingsVisible = ref(false)

  // --- Export dialog ---
  const exportVisible = ref(false)
  const { isEmpty, exportAsHTML, exportAsPDF, exportAsMarkdown } = useExport(
    activeFileTitle,
    content,
    renderedHtml,
  )

  function handleExportHtml(): void {
    exportAsHTML()
    exportVisible.value = false
  }

  function handleExportPdf(): void {
    exportAsPDF()
  }

  function handleExportMarkdown(): void {
    exportAsMarkdown()
    exportVisible.value = false
  }

  // --- Delete confirmation dialog ---
  const deleteDialogVisible = ref(false)
  const pendingDeleteId = ref<string | null>(null)

  function requestDeleteFile(id: string): void {
    pendingDeleteId.value = id
    deleteDialogVisible.value = true
  }

  async function handleConfirmDelete(): Promise<void> {
    if (pendingDeleteId.value) {
      await deleteFile(pendingDeleteId.value)
      pendingDeleteId.value = null
      // Update editor content to the new active file
      const newContent = getActiveContent()
      content.value = newContent
      renderContent(newContent)
    }
  }

  function handleCancelDelete(): void {
    pendingDeleteId.value = null
  }

  // --- File operations ---
  function handleSelectFile(id: string): void {
    openFile(id)
    const newContent = getActiveContent()
    content.value = newContent
    renderContent(newContent)
  }

  async function handleCreateFile(): Promise<void> {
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
  function handleContentChange(value: string): void {
    onContentChange(value)
    if (preferences.autoSave) {
      saveContent(value)
    }
  }

  // --- ImageLightbox ---
  const lightboxVisible = ref(false)
  const lightboxSrc = ref('')
  const lightboxSvgContent = ref('')
  const lightboxType = ref<'image' | 'svg'>('image')

  function handleImageClick(src: string): void {
    lightboxSrc.value = src
    lightboxSvgContent.value = ''
    lightboxType.value = 'image'
    lightboxVisible.value = true
  }

  function handleMermaidClick(svgContent: string): void {
    lightboxSvgContent.value = svgContent
    lightboxSrc.value = ''
    lightboxType.value = 'svg'
    lightboxVisible.value = true
  }

  // --- Toast ---
  const toastRef = ref<InstanceType<typeof ToastNotification> | null>(null)

  onMounted(async () => {
    // Register toast function for file manager quota errors
    if (toastRef.value) {
      registerToast((message, type) => toastRef.value?.show(message, type))
    }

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
      <TheToolbar
        :file-title="activeFileTitle"
        :sidebar-visible="sidebarVisible"
        @toggle-sidebar="toggleSidebar"
        @open-export="exportVisible = true"
        @open-settings="settingsVisible = true"
      />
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
          ref="editorRef"
          :model-value="content"
          :line-numbers="preferences.lineNumbers"
          :word-wrap="preferences.wordWrap"
          @update:model-value="handleContentChange"
          @cursor-change="onCursorChange"
          @scroll="handleEditorScroll"
        />
        <EditorStatusBar :editor-state="editorState" />
      </div>
    </template>

    <template #preview>
      <div class="preview-area">
        <PreviewToolbar
          :sync-scroll-enabled="syncScrollEnabled"
          @export-html="handleExportHtml"
          @export-pdf="handleExportPdf"
          @export-markdown="handleExportMarkdown"
          @toggle-sync-scroll="handleToggleSyncScroll"
        />
        <MarkdownPreview
          ref="previewRef"
          :html="renderedHtml"
          @image-click="handleImageClick"
          @mermaid-click="handleMermaidClick"
          @scroll="handlePreviewScroll"
        />
      </div>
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

  <!-- Export dialog -->
  <ExportDialog
    v-model:visible="exportVisible"
    :title="activeFileTitle"
    :is-empty="isEmpty"
    @export-html="handleExportHtml"
    @export-pdf="handleExportPdf"
    @export-markdown="handleExportMarkdown"
  />

  <!-- Image / Mermaid Lightbox -->
  <ImageLightbox
    v-model:visible="lightboxVisible"
    :src="lightboxSrc"
    :svg-content="lightboxSvgContent"
    :type="lightboxType"
    @close="lightboxVisible = false"
  />

  <!-- Toast notifications (storage quota warnings etc.) -->
  <ToastNotification ref="toastRef" />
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

  .preview-area {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
  }

  /* Mermaid styles */
  .mermaid-container {
    cursor: zoom-in;
  }

  .mermaid-container svg {
    max-width: 100%;
    height: auto;
  }

  /* Mermaid error display */
  .mermaid-error {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 12px 16px;
    background-color: rgba(239, 68, 68, 0.08);
    border: 1px solid rgba(239, 68, 68, 0.3);
    border-radius: 6px;
    font-size: 13px;
    color: #dc2626;
  }

  .mermaid-error-icon {
    flex-shrink: 0;
    font-size: 16px;
  }

  .mermaid-error-text {
    word-break: break-all;
  }

  /* Clickable images in preview */
  .markdown-preview img {
    cursor: zoom-in;
  }

  /* Print styles for PDF export */
  @media print {
    .toolbar-area,
    .sidebar-area,
    .editor-panel,
    .resize-handle,
    .preview-toolbar {
      display: none !important;
    }

    .app-layout {
      height: auto !important;
    }

    .main-area,
    .split-panel,
    .preview-panel {
      display: block !important;
      width: 100% !important;
      height: auto !important;
      overflow: visible !important;
    }

    .markdown-preview {
      height: auto !important;
      overflow: visible !important;
      padding: 0 !important;
    }
  }
</style>
