<script setup lang="ts">
import { watch, useTemplateRef } from 'vue'
import { lessons } from '../lessons'
import { step } from '../composables/session'

const stepNav = useTemplateRef('stepNav')
watch(step, () => {
  const nav = stepNav.value!
  const active = nav.querySelector<HTMLButtonElement>('[aria-current]')!
  nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2
}, { flush: 'post' })
</script>

<template>
  <nav ref="stepNav" aria-label="演示步骤">
    <button :aria-current="step === -1 ? 'page' : undefined" @click="step = -1">前言</button>
    <button v-for="(item, index) in lessons" :key="item.name"
      :aria-current="step === index ? 'step' : undefined" @click="step = index">
      <b>{{ String(index).padStart(2, '0') }}</b>{{ item.name }}
    </button>
  </nav>
</template>

<style scoped>
nav {
  position: relative;
  display: flex;
  overflow-x: auto;
  scrollbar-width: none;
}
nav::-webkit-scrollbar { display: none; }
@media (prefers-reduced-motion: no-preference) {
  nav { scroll-behavior: smooth; }
}
nav button { flex: 1 0 auto; white-space: nowrap; padding: 14px 20px; border-bottom: 2px solid var(--line); color: #97a9ad; }
nav b { margin-right: 12px; font-size: 13px; }
nav button[aria-current] { border-color: #327c70; }
@media (max-width: 820px) {
  nav button { font-size: 14px; padding: 12px 14px; }
  nav b { margin-right: 8px; }
}
</style>
