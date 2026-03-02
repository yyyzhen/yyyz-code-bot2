<script setup lang="ts">
  defineProps<{
    icon: string
    tooltip?: string
    disabled?: boolean
    active?: boolean
  }>()
</script>

<template>
  <button
    class="icon-button"
    :class="{ 'is-active': active, 'is-disabled': disabled }"
    :disabled="disabled"
    :title="tooltip"
    :aria-label="tooltip"
    :aria-pressed="active"
    type="button"
  >
    <span
      :class="icon"
      aria-hidden="true"
    ></span>
  </button>
</template>

<style scoped>
  .icon-button {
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
    flex-shrink: 0;
  }

  .icon-button:hover:not(.is-disabled) {
    background-color: var(--color-hover);
    color: var(--color-text);
  }

  .icon-button.is-active {
    background-color: var(--color-active);
    color: var(--color-primary);
  }

  .icon-button.is-disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .icon-button:focus-visible {
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
  }
</style>
