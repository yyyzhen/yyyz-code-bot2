<script setup lang="ts">
  import { ref, watch, nextTick, onMounted, onUnmounted } from 'vue'
  import { renderMermaid } from '@/services/mermaid.service'

  const props = defineProps<{
    html: string
  }>()

  const emit = defineEmits<{
    rendered: []
    imageClick: [src: string]
    mermaidClick: [svgContent: string]
    scroll: [scrollEl: HTMLElement]
  }>()

  const previewRef = ref<HTMLElement | null>(null)
  const isMermaidLoading = ref(false)

  /** Run Mermaid on any `.mermaid` elements inside the preview container. */
  async function processMermaidBlocks(): Promise<void> {
    const container = previewRef.value
    if (!container) return

    const hasMermaid = container.querySelector('pre.mermaid') !== null
    if (!hasMermaid) return

    isMermaidLoading.value = true
    try {
      await renderMermaid(container)
    } finally {
      isMermaidLoading.value = false
    }
  }

  // Re-render Mermaid and notify consumers after each HTML update
  watch(
    () => props.html,
    async () => {
      await nextTick()
      await processMermaidBlocks()
      emit('rendered')
    },
  )

  // --- Event delegation for image and Mermaid diagram clicks ---

  function handlePreviewClick(event: MouseEvent): void {
    const target = event.target as HTMLElement

    // Image click: skip broken images (naturalWidth === 0 after load)
    if (target.tagName === 'IMG') {
      const img = target as HTMLImageElement
      // Only open if image loaded successfully
      if (img.complete && img.naturalWidth > 0) {
        emit('imageClick', img.src)
      }
      return
    }

    // Mermaid SVG click: look for an SVG inside .mermaid-container
    const mermaidContainer = target.closest('.mermaid-container')
    if (mermaidContainer) {
      const svg = mermaidContainer.querySelector('svg')
      if (svg) {
        emit('mermaidClick', svg.outerHTML)
      }
    }
  }

  function handlePreviewScroll(): void {
    if (previewRef.value) {
      emit('scroll', previewRef.value)
    }
  }

  /** Expose the preview scroll element for external sync. */
  function getScrollerEl(): HTMLElement | null {
    return previewRef.value ?? null
  }

  defineExpose({ getScrollerEl })

  onMounted(() => {
    previewRef.value?.addEventListener('click', handlePreviewClick)
    previewRef.value?.addEventListener('scroll', handlePreviewScroll)
  })

  onUnmounted(() => {
    previewRef.value?.removeEventListener('click', handlePreviewClick)
    previewRef.value?.removeEventListener('scroll', handlePreviewScroll)
  })
</script>

<template>
  <div class="preview-wrapper">
    <!-- Mermaid loading indicator -->
    <div
      v-if="isMermaidLoading"
      class="mermaid-loading"
      aria-live="polite"
    >
      <span class="i-lucide-loader-circle mermaid-loading-icon" aria-hidden="true"></span>
      正在加载图表...
    </div>

    <!--
      v-html is intentional here. XSS is mitigated because markdown-it is configured
      with html:false, so raw HTML tags in user input are escaped before rendering.
    -->
    <!-- eslint-disable vue/no-v-html -->
    <div
      ref="previewRef"
      class="markdown-preview"
      v-html="html"
    />
    <!-- eslint-enable vue/no-v-html -->
  </div>
</template>

<style>
  @import '@/assets/styles/markdown-preview.css';
</style>

<style scoped>
  .preview-wrapper {
    position: relative;
    height: 100%;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .markdown-preview {
    flex: 1;
    overflow-y: auto;
  }

  /* Mermaid loading overlay */
  .mermaid-loading {
    position: absolute;
    top: 8px;
    right: 12px;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    background-color: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: 20px;
    font-size: 12px;
    color: var(--color-text-secondary);
    z-index: 10;
    pointer-events: none;
  }

  .mermaid-loading-icon {
    animation: spin 1s linear infinite;
    font-size: 14px;
  }

  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
</style>
