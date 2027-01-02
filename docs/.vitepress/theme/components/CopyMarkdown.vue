<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useData, withBase } from 'vitepress'

const { page, lang } = useData()
const actions = ['markdown', 'link'] as const
type Action = typeof actions[number]
const active = ref<Action>()
const state = ref<'idle' | 'copying' | 'copied' | 'failed'>('idle')
const labels = computed(() => lang.value.startsWith('en')
  ? { markdown: 'Copy Markdown', link: 'Copy link', copying: 'Copying…', copied: 'Copied', failed: 'Copy failed' }
  : { markdown: '复制 Markdown', link: '复制链接', copying: '复制中…', copied: '已复制', failed: '复制失败' })

function status(action: Action) {
  return active.value === action ? state.value : 'idle'
}

function label(action: Action) {
  const current = status(action)
  return labels.value[current === 'idle' ? action : current]
}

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

async function copy(action: Action) {
  clearTimeout(timer)
  active.value = action
  state.value = 'copying'
  try {
    if (action === 'markdown' && navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
      // Safari requires starting the write during the click, before the fetch completes.
      const text = loadMarkdown().then(value => new Blob([value], { type: 'text/plain' }))
      await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text })])
    } else {
      const text = action === 'link' ? window.location.href : await loadMarkdown()
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text)
      else copyPlainText(text)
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
  <div v-if="!page.isNotFound" class="doc-copy">
    <button
      v-for="action in actions"
      :key="action"
      type="button"
      :class="['copy-' + action, status(action)]"
      :aria-label="label(action)"
      :title="labels[action]"
      :disabled="state === 'copying'"
      @click="copy(action)"
    >
      <span v-if="action === 'link' && status(action) !== 'copied'" class="i-ic-round-link" aria-hidden="true" />
      <span v-else class="icon" aria-hidden="true" />
      <span class="label" aria-live="polite">{{ label(action) }}</span>
    </button>
  </div>
</template>

<style scoped>
.doc-copy {
  float: inline-end;
  position: relative;
  z-index: 1;
  display: inline-flex;
  margin: 6px 0 4px 14px;
}
button {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 32px;
  padding: 0 10px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-2);
  font-size: 13px;
  white-space: nowrap;
  font-weight: 500;
  line-height: 1.45;
  transition: background-color .2s, color .2s;
}
.copy-markdown {
  min-width: 140px;
  border-radius: 8px 0 0 8px;
}
.copy-link {
  min-width: 98px;
  border-inline-start: 0;
  border-radius: 0 8px 8px 0;
}
button:is(:hover, :focus-visible, .copied) {
  color: var(--vp-c-brand-1);
  background: var(--vp-c-bg-soft);
}
button:focus-visible { z-index: 1; outline: 2px solid var(--vp-c-brand-1); }
button.failed { color: var(--vp-c-danger-1); }
.icon, .i-ic-round-link {
  width: 16px;
  height: 16px;
}
.icon {
  background-color: currentColor;
  mask: var(--vp-icon-copy) center / contain no-repeat;
}
.copied .icon { mask-image: var(--vp-icon-copied); }
@media (max-width: 720px), (min-width: 960px) and (max-width: 1100px) {
  :global(.doc-copy + .main .vp-doc h1) {
    text-wrap: balance;
  }
  .doc-copy { margin-top: 2px; }
  .doc-copy button {
    min-width: 36px;
    min-height: 36px;
    padding: 0 8px;
  }
  .label {
    position: absolute;
    inset-inline-end: 0;
    top: calc(100% + 4px);
    padding: 4px 8px;
    border-radius: 6px;
    background: var(--vp-c-bg-elv);
    box-shadow: var(--vp-shadow-2);
    pointer-events: none;
  }
  .idle .label { opacity: 0; }
}
</style>
