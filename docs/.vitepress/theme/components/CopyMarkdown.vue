<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useData, withBase } from 'vitepress'

const { page, lang } = useData()
const state = ref<'idle' | 'copying' | 'copied' | 'failed'>('idle')
const labels = computed(() => lang.value.startsWith('en')
  ? { idle: 'Copy Markdown', copying: 'Copying…', copied: 'Copied', failed: 'Copy failed' }
  : { idle: '复制 Markdown', copying: '复制中…', copied: '已复制', failed: '复制失败' })
let timer: ReturnType<typeof setTimeout>
const controller = new AbortController()
onBeforeUnmount(() => {
  controller.abort()
  clearTimeout(timer)
})

async function loadMarkdown() {
  const response = await fetch(withBase('/' + page.value.relativePath), { signal: controller.signal })
  if (!response.ok || response.headers.get('content-type')?.includes('text/html')) {
    throw new Error('Markdown unavailable')
  }
  return response.text()
}

function copyPlainText(text: string) {
  const input = document.createElement('textarea')
  input.value = text
  input.style.cssText = 'position: fixed; left: -9999px; top: 0'
  document.body.append(input)
  try {
    input.select()
    if (!document.execCommand('copy')) throw new Error('Copy failed')
  } finally {
    input.remove()
  }
}

async function copy() {
  clearTimeout(timer)
  state.value = 'copying'
  try {
    if (navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
      // Safari requires starting the write during the click, before the fetch completes.
      const text = loadMarkdown().then(value => new Blob([value], { type: 'text/plain' }))
      await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text })])
    } else if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(await loadMarkdown())
    } else {
      copyPlainText(await loadMarkdown())
    }
    state.value = 'copied'
  } catch {
    if (controller.signal.aborted) return
    state.value = 'failed'
  }
  timer = setTimeout(() => state.value = 'idle', 2000)
}
</script>

<template>
  <button
    v-if="!page.isNotFound"
    type="button"
    class="copy-markdown"
    :class="state"
    :aria-label="labels[state]"
    :title="labels.idle"
    :disabled="state === 'copying'"
    @click="copy"
  >
    <span class="icon" aria-hidden="true" />
    <span class="label" aria-live="polite">{{ labels[state] }}</span>
  </button>
</template>

<style scoped>
.copy-markdown {
  float: inline-end;
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 132px;
  min-height: 32px;
  margin: 6px 0 4px 14px;
  padding: 0 10px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-2);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.45;
  transition: background-color .2s, color .2s;
}
.copy-markdown:is(:hover, :focus-visible, .copied) {
  color: var(--vp-c-brand-1);
  background: var(--vp-c-bg-soft);
}
.copy-markdown.failed { color: var(--vp-c-danger-1); }
.icon {
  width: 16px;
  height: 16px;
  background-color: currentColor;
  mask: var(--vp-icon-copy) center / contain no-repeat;
}
.copied .icon { mask-image: var(--vp-icon-copied); }
@media (max-width: 640px) {
  :global(.copy-markdown + .main .vp-doc h1) {
    text-wrap: balance;
  }
  .copy-markdown {
    min-width: 36px;
    min-height: 36px;
    margin-top: 2px;
    padding: 0 8px;
  }
  .label {
    position: absolute;
    inset-inline-end: 0;
    top: calc(100% + 4px);
    white-space: nowrap;
    padding: 4px 8px;
    border-radius: 6px;
    background: var(--vp-c-bg-elv);
    box-shadow: var(--vp-shadow-2);
    pointer-events: none;
  }
  .idle .label { opacity: 0; }
}
</style>
