<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ scores: Float64Array, best: number | null, threshold: number }>()
const peak = computed(() => Math.max(...props.scores))
const points = computed(() => {
  const scale = peak.value ? 100 / peak.value : 0
  return Array.from(props.scores, (score, t) => `${t},${100 - score * scale}`).join(' ')
})
</script>

<template>
  <div class="variance">
    <div class="caption">
      <span>类间方差</span>
      <span v-if="best !== null">峰值 {{ peak.toFixed(1) }} · 阈值 {{ best }}</span>
      <span v-else>单一灰度，无法分组</span>
    </div>
    <div class="curve">
      <svg viewBox="0 0 256 100" preserveAspectRatio="none" role="img" aria-label="阈值与类间方差曲线">
        <polyline :points="points" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/>
      </svg>
      <i :style="{ left: threshold / 256 * 100 + '%' }"></i>
      <b v-if="best !== null" :style="{ left: best / 256 * 100 + '%' }"></b>
    </div>
    <div class="ticks"><span>0</span><span>64</span><span>128</span><span>192</span><span>255</span></div>
  </div>
</template>

<style scoped>
.variance { margin: 0 14px 0 58px; font-size: 12px; color: #b4c2c5; font-variant-numeric: tabular-nums; }
.caption, .ticks { display: flex; justify-content: space-between; }
.caption { margin: 0 0 10px -52px; }
.curve { position: relative; height: 12cqh; border: solid #637579; border-width: 0 0 1px 1px; color: var(--accent); }
svg { width: 100%; height: 100%; overflow: visible; }
i { position: absolute; inset-block: 0; border-left: 2px dashed #ffbe70; }
b { position: absolute; top: 0; width: 9px; height: 9px; border-radius: 50%; background: currentColor; transform: translate(-50%, -50%); }
</style>
