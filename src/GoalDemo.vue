<script setup lang="ts">
import { ref } from 'vue'

const raised = ref(false)
</script>

<template>
  <div class="demo" :class="{ raised }">
    <svg viewBox="0 0 480 210" role="img" aria-label="抬眉使眉眼间距增大，角色随之跳起">
      <g fill="none" stroke="currentColor" stroke-linecap="round">
        <path class="brow" d="M36 86 Q94 54 155 83" stroke-width="11"/>
        <path d="M36 130 Q92 68 155 130 Q92 183 36 130Z" stroke-width="4"/>
        <circle cx="96" cy="128" r="18" fill="var(--accent)" stroke="none"/>
        <path d="M206 112H266 M254 100L266 112 254 124" stroke="var(--accent)" stroke-width="4"/>
        <path d="M316 163H458" stroke="#59706e" stroke-width="3"/>
      </g>
      <g class="player" @animationend="raised = false">
        <rect x="359" y="106" width="56" height="56" rx="12" fill="var(--accent)"/>
        <path d="M381 124v9 M397 124v9" stroke="#0b1012" stroke-width="5"/>
      </g>
    </svg>
    <button :disabled="raised" @click="raised = true">演示抬眉跳跃</button>
  </div>
</template>

<style scoped>
.demo { width: min(90%, 640px, 150cqh); text-align: center; }
svg { display: block; width: 100%; }
button { padding: 10px 22px; background: var(--accent); color: #092721; border-radius: 8px; font-weight: 600; }
button:enabled:hover { background: #94ffe9; }
.raised .brow { animation: lift 1.3s ease; }
.raised .player { animation: jump 1s .2s ease; }

@keyframes lift { 20%, 65% { transform: translateY(-38px); } }
@keyframes jump { 45% { transform: translateY(-90px); } }

</style>
