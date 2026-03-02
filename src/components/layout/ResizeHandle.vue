<script setup lang="ts">
  import { ref } from 'vue'

  const emit = defineEmits<{
    resize: [ratio: number]
  }>()

  const props = defineProps<{
    containerRef: HTMLElement | null
  }>()

  const isDragging = ref(false)

  function handleMouseDown(event: MouseEvent) {
    event.preventDefault()
    isDragging.value = true

    const onMouseMove = (e: MouseEvent) => {
      if (!props.containerRef) return

      const containerRect = props.containerRef.getBoundingClientRect()
      const offsetX = e.clientX - containerRect.left
      const totalWidth = containerRect.width

      // Calculate ratio and clamp between 30% and 70%
      const ratio = Math.min(0.7, Math.max(0.3, offsetX / totalWidth))
      emit('resize', ratio)
    }

    const onMouseUp = () => {
      isDragging.value = false
      document.removeEventListener('mousemove', onMouseMove)
      document.removeEventListener('mouseup', onMouseUp)
    }

    document.addEventListener('mousemove', onMouseMove)
    document.addEventListener('mouseup', onMouseUp)
  }
</script>

<template>
  <div
    class="resize-handle"
    :class="{ 'is-dragging': isDragging }"
    @mousedown="handleMouseDown"
  ></div>
</template>

<style scoped>
  .resize-handle {
    width: 4px;
    cursor: col-resize;
    background-color: var(--color-border);
    flex-shrink: 0;
    transition: background-color 0.2s;
    position: relative;
  }

  .resize-handle::after {
    content: '';
    position: absolute;
    top: 0;
    left: -3px;
    right: -3px;
    bottom: 0;
  }

  .resize-handle:hover,
  .resize-handle.is-dragging {
    background-color: var(--color-primary);
  }
</style>
