<script setup lang="ts">
  import { watch, nextTick } from 'vue'

  const props = defineProps<{
    html: string
  }>()

  const emit = defineEmits<{
    rendered: []
  }>()

  // Emit 'rendered' after each HTML update so consumers (e.g. Mermaid, image zoom) can hook in
  watch(
    () => props.html,
    async () => {
      await nextTick()
      emit('rendered')
    },
  )
</script>

<template>
  <!--
    v-html is intentional here. XSS is mitigated because markdown-it is configured
    with html:false, so raw HTML tags in user input are escaped before rendering.
  -->
  <!-- eslint-disable vue/no-v-html -->
  <div
    class="markdown-preview"
    v-html="html"
  />
  <!-- eslint-enable vue/no-v-html -->
</template>

<style>
  @import '@/assets/styles/markdown-preview.css';
</style>
