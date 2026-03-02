<script setup lang="ts">
  import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'

  // ---- Props & Emits -------------------------------------------------------

  const props = defineProps<{
    visible: boolean
    src?: string
    svgContent?: string
    type: 'image' | 'svg'
  }>()

  const emit = defineEmits<{
    'update:visible': [value: boolean]
    close: []
  }>()

  // ---- Focus management -------------------------------------------------------

  const lightboxRef = ref<HTMLElement | null>(null)
  let previouslyFocusedEl: HTMLElement | null = null

  // ---- Zoom state ----------------------------------------------------------

  const MIN_SCALE = 0.25
  const MAX_SCALE = 4.0
  const ZOOM_STEP = 0.1

  const scale = ref(1)
  const translateX = ref(0)
  const translateY = ref(0)

  // ---- Drag state ----------------------------------------------------------

  const isDragging = ref(false)
  const dragStartX = ref(0)
  const dragStartY = ref(0)
  const dragStartTranslateX = ref(0)
  const dragStartTranslateY = ref(0)

  // ---- Computed ------------------------------------------------------------

  const scalePercent = computed(() => Math.round(scale.value * 100))

  const cursorStyle = computed(() => {
    if (scale.value <= 1) return 'default'
    return isDragging.value ? 'grabbing' : 'grab'
  })

  const contentTransform = computed(
    () => `translate(${translateX.value}px, ${translateY.value}px) scale(${scale.value})`,
  )

  // ---- Close ---------------------------------------------------------------

  function close(): void {
    emit('update:visible', false)
    emit('close')
  }

  function handleOverlayClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      close()
    }
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (!props.visible) return
    if (event.key === 'Escape') {
      close()
    }
  }

  // ---- Zoom ----------------------------------------------------------------

  /**
   * Clamp a value between min and max.
   */
  function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value))
  }

  /**
   * Zoom toward the given viewport coordinate (mouseX, mouseY).
   * The point under the cursor stays fixed during zoom.
   */
  function zoomAt(newScale: number, mouseX: number, mouseY: number): void {
    const clamped = clamp(newScale, MIN_SCALE, MAX_SCALE)
    const ratio = clamped / scale.value

    // Adjust translation so the point under the cursor stays fixed
    translateX.value = mouseX + (translateX.value - mouseX) * ratio
    translateY.value = mouseY + (translateY.value - mouseY) * ratio

    scale.value = clamped
    clampTranslation()
  }

  function handleWheel(event: WheelEvent): void {
    event.preventDefault()

    const delta = event.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP
    const newScale = scale.value + delta

    // Mouse position relative to the viewport centre (where our content is centred)
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
    const mouseX = event.clientX - rect.left - rect.width / 2
    const mouseY = event.clientY - rect.top - rect.height / 2

    zoomAt(newScale, mouseX, mouseY)
  }

  function resetZoom(): void {
    scale.value = 1
    translateX.value = 0
    translateY.value = 0
  }

  function zoomIn(): void {
    scale.value = clamp(scale.value + ZOOM_STEP, MIN_SCALE, MAX_SCALE)
    clampTranslation()
  }

  function zoomOut(): void {
    scale.value = clamp(scale.value - ZOOM_STEP, MIN_SCALE, MAX_SCALE)
    clampTranslation()
  }

  /**
   * Limit translation so the content cannot be dragged completely out of view.
   * Allows at least 100px of the content to remain visible.
   */
  function clampTranslation(): void {
    const MARGIN = 100
    const maxOffset = MARGIN + (scale.value - 1) * 400
    translateX.value = clamp(translateX.value, -maxOffset, maxOffset)
    translateY.value = clamp(translateY.value, -maxOffset, maxOffset)
  }

  // ---- Drag ----------------------------------------------------------------

  function handleMousedown(event: MouseEvent): void {
    // Only drag when zoomed in
    if (scale.value <= 1) return
    event.preventDefault()

    isDragging.value = true
    dragStartX.value = event.clientX
    dragStartY.value = event.clientY
    dragStartTranslateX.value = translateX.value
    dragStartTranslateY.value = translateY.value
  }

  function handleMousemove(event: MouseEvent): void {
    if (!isDragging.value) return

    translateX.value = dragStartTranslateX.value + (event.clientX - dragStartX.value)
    translateY.value = dragStartTranslateY.value + (event.clientY - dragStartY.value)
    clampTranslation()
  }

  function handleMouseup(): void {
    isDragging.value = false
  }

  // ---- Lifecycle -----------------------------------------------------------

  // Reset zoom and position whenever the lightbox opens; manage focus
  watch(
    () => props.visible,
    async (visible) => {
      if (visible) {
        previouslyFocusedEl = document.activeElement as HTMLElement
        resetZoom()
        await nextTick()
        // Focus the first toolbar button (zoom-out) so keyboard users can interact
        const firstBtn = lightboxRef.value?.querySelector<HTMLElement>('button')
        firstBtn?.focus()
      } else {
        previouslyFocusedEl?.focus()
        previouslyFocusedEl = null
      }
    },
  )

  onMounted(() => {
    document.addEventListener('keydown', handleKeydown)
    document.addEventListener('mousemove', handleMousemove)
    document.addEventListener('mouseup', handleMouseup)
  })

  onUnmounted(() => {
    document.removeEventListener('keydown', handleKeydown)
    document.removeEventListener('mousemove', handleMousemove)
    document.removeEventListener('mouseup', handleMouseup)
  })
</script>

<template>
  <Teleport to="body">
    <Transition name="lightbox">
      <div
        v-if="visible"
        ref="lightboxRef"
        class="lightbox-overlay"
        role="dialog"
        aria-modal="true"
        aria-label="图片预览"
        @click="handleOverlayClick"
        @wheel.prevent="handleWheel"
      >
        <!-- Content area (centred) -->
        <div
          class="lightbox-content"
          :style="{ transform: contentTransform, cursor: cursorStyle }"
          @mousedown="handleMousedown"
        >
          <!-- Rendered SVG (Mermaid diagrams) -->
          <!-- eslint-disable vue/no-v-html -->
          <div
            v-if="type === 'svg' && svgContent"
            class="lightbox-svg"
            v-html="svgContent"
          />
          <!-- eslint-enable vue/no-v-html -->

          <!-- Raster image -->
          <img
            v-else-if="type === 'image' && src"
            class="lightbox-image"
            :src="src"
            alt="预览图片"
            draggable="false"
          />
        </div>

        <!-- Toolbar (outside the transformed content) -->
        <div
          class="lightbox-toolbar"
          @click.stop
        >
          <!-- Zoom controls -->
          <button
            class="lightbox-btn"
            type="button"
            title="缩小"
            aria-label="缩小"
            @click="zoomOut"
          >
            <span class="i-lucide-zoom-out" aria-hidden="true"></span>
          </button>

          <button
            class="lightbox-scale-label"
            type="button"
            title="重置缩放"
            aria-label="重置缩放"
            @click="resetZoom"
          >
            {{ scalePercent }}%
          </button>

          <button
            class="lightbox-btn"
            type="button"
            title="放大"
            aria-label="放大"
            @click="zoomIn"
          >
            <span class="i-lucide-zoom-in" aria-hidden="true"></span>
          </button>

          <!-- Close button -->
          <div class="lightbox-toolbar-divider"></div>
          <button
            class="lightbox-btn"
            type="button"
            title="关闭 (Esc)"
            aria-label="关闭"
            @click="close"
          >
            <span class="i-lucide-x" aria-hidden="true"></span>
          </button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
  .lightbox-overlay {
    position: fixed;
    inset: 0;
    background-color: rgba(0, 0, 0, 0.85);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 2000;
    overflow: hidden;
  }

  /* The actual image / SVG content */
  .lightbox-content {
    position: relative;
    transform-origin: center center;
    user-select: none;
  }

  .lightbox-image {
    display: block;
    max-width: 90vw;
    max-height: 85vh;
    border-radius: 4px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
    pointer-events: none;
  }

  .lightbox-svg {
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: #ffffff;
    border-radius: 8px;
    padding: 24px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
    max-width: 90vw;
    max-height: 85vh;
    overflow: auto;
  }

  /* Make the injected SVG fill available space nicely */
  .lightbox-svg :deep(svg) {
    max-width: 80vw;
    max-height: 75vh;
    width: auto;
    height: auto;
  }

  /* Bottom toolbar */
  .lightbox-toolbar {
    position: fixed;
    bottom: 24px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 6px 10px;
    background-color: rgba(30, 30, 30, 0.9);
    backdrop-filter: blur(8px);
    border: 1px solid rgba(255, 255, 255, 0.15);
    border-radius: 32px;
    z-index: 2001;
  }

  .lightbox-btn {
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
    color: rgba(255, 255, 255, 0.85);
    font-size: 16px;
    transition: background-color 0.15s, color 0.15s;
  }

  .lightbox-btn:hover {
    background-color: rgba(255, 255, 255, 0.15);
    color: #ffffff;
  }

  .lightbox-scale-label {
    min-width: 52px;
    height: 28px;
    padding: 0 8px;
    border: none;
    background: rgba(255, 255, 255, 0.08);
    border-radius: 4px;
    color: rgba(255, 255, 255, 0.85);
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    font-family: 'JetBrains Mono', Consolas, monospace;
    transition: background-color 0.15s;
  }

  .lightbox-scale-label:hover {
    background-color: rgba(255, 255, 255, 0.15);
    color: #ffffff;
  }

  .lightbox-toolbar-divider {
    width: 1px;
    height: 20px;
    background-color: rgba(255, 255, 255, 0.2);
    margin: 0 4px;
  }

  /* Fade transition */
  .lightbox-enter-active,
  .lightbox-leave-active {
    transition: opacity 0.2s ease;
  }

  .lightbox-enter-from,
  .lightbox-leave-to {
    opacity: 0;
  }
</style>
