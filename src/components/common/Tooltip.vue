<script setup lang="ts">
  import { ref } from 'vue'

  defineProps<{
    text: string
    position?: 'top' | 'bottom' | 'left' | 'right'
  }>()

  const isVisible = ref(false)

  function show() {
    isVisible.value = true
  }

  function hide() {
    isVisible.value = false
  }
</script>

<template>
  <div
    class="tooltip-wrapper"
    @mouseenter="show"
    @mouseleave="hide"
    @focusin="show"
    @focusout="hide"
  >
    <slot />
    <div
      v-if="isVisible"
      class="tooltip-content"
      :class="`tooltip-${position ?? 'top'}`"
      role="tooltip"
    >
      {{ text }}
    </div>
  </div>
</template>

<style scoped>
  .tooltip-wrapper {
    position: relative;
    display: inline-flex;
  }

  .tooltip-content {
    position: absolute;
    z-index: 100;
    padding: 4px 8px;
    background-color: var(--color-tooltip-bg);
    color: var(--color-tooltip-text);
    border-radius: 4px;
    font-size: 12px;
    white-space: nowrap;
    pointer-events: none;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
  }

  .tooltip-top {
    bottom: calc(100% + 6px);
    left: 50%;
    transform: translateX(-50%);
  }

  .tooltip-bottom {
    top: calc(100% + 6px);
    left: 50%;
    transform: translateX(-50%);
  }

  .tooltip-left {
    right: calc(100% + 6px);
    top: 50%;
    transform: translateY(-50%);
  }

  .tooltip-right {
    left: calc(100% + 6px);
    top: 50%;
    transform: translateY(-50%);
  }
</style>
