<script setup lang="ts">
import type { GridSize } from '../composables/sponsor-grid'
import { ref } from 'vue'
import { useSponsorsGrid } from '../composables/sponsor-grid'

export interface Sponsor {
  name: string
  img: string
  url: string
}
interface Props {
  size?: GridSize
  data: Sponsor[]
}
const props = withDefaults(defineProps<Props>(), {
  size: 'medium'
})

const el = ref(null)

useSponsorsGrid({ el, size: props.size })

const isExternal = (url?: string) => Boolean(url && /^https?:\/\//.test(url))
</script>

<template>
  <div class="sponsor-grid" :class="[size]" ref="el">
    <div
      v-for="sponsor in data"
      :key="sponsor.name"
      class="sponsor-grid-item"
    >
      <component
        :is="isExternal(sponsor.url) ? 'a' : 'div'"
        class="sponsor-grid-link"
        :href="isExternal(sponsor.url) ? sponsor.url : undefined"
        :target="isExternal(sponsor.url) ? '_blank' : undefined"
        :rel="isExternal(sponsor.url) ? 'noreferrer' : undefined"
        :title="sponsor.name"
      >
        <article class="sponsor-grid-box">
          <img
            class="sponsor-grid-image"
            :src="sponsor.img"
            :alt="sponsor.name"
            loading="lazy"
          />
          <span class="sponsor-grid-name">{{ sponsor.name }}</span>
        </article>
      </component>
    </div>
  </div>
</template>
