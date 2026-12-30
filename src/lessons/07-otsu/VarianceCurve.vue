<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  scores: Float64Array, first: number, last: number, best: number | null,
  threshold: number, name: string, minimize: boolean, scanning: boolean
}>()
const digits = computed(() => props.name === '占比乘积' ? 4 : 2)
const peak = computed(() => Math.max(...props.scores))
function y(t: number) {
  return peak.value ? 100 - props.scores[t] / peak.value * 100 : 100
}
const points = computed(() => {
  const end = props.scanning ? Math.min(props.threshold, props.last) : props.last
  const values = []
  for (let t = props.first; t <= end; t++) values.push(t + ',' + y(t))
  return values.join(' ')
})
</script>

<template>
  <div class="variance">
    <div class="caption">
      <span>{{ name }} · 越{{ minimize ? '小' : '大' }}越好</span>
      <span v-if="!scanning && best !== null">最佳阈值 {{ best }} · 最佳得分 {{ scores[best].toFixed(digits) }}</span>
      <span v-else-if="!scanning">单一灰度，无法分组</span>
    </div>
    <div v-if="scanning" class="scores">
      <span>当前阈值<strong>{{ threshold }} / 255</strong></span>
      <span>当前得分<strong>{{ threshold >= first && threshold <= last ? scores[threshold].toFixed(digits) : '跳过' }}</strong></span>
      <span>目前最佳阈值<strong>{{ best ?? '—' }}</strong></span>
      <span>最佳得分<strong>{{ best === null ? '—' : scores[best].toFixed(digits) }}</strong></span>
    </div>
    <div class="curve">
      <svg viewBox="0 0 256 100" preserveAspectRatio="none" role="img" :aria-label="name + '随阈值变化的曲线'">
        <polyline :points="points" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/>
      </svg>
      <i :style="{ left: threshold / 256 * 100 + '%' }"></i>
      <b v-if="best !== null" :style="{ top: y(best) + '%', left: best / 256 * 100 + '%' }"></b>
    </div>
    <div class="ticks"><span>0</span><span>64</span><span>128</span><span>192</span><span>255</span></div>
  </div>
</template>

<style scoped>
.variance { margin: 0 14px 0 58px; font-size: 12px; color: #b4c2c5; font-variant-numeric: tabular-nums; }
.caption, .ticks { display: flex; justify-content: space-between; }
.caption { margin: 0 0 10px -52px; }
.scores { display: grid; grid-template-columns: repeat(4, 1fr); margin: 0 0 12px -52px; }
.scores strong { display: block; color: #ffbe70; font-size: clamp(13px, 1.7cqw, 17px); }
.scores span:nth-child(n+3) strong { color: #ffda81; }
.curve { position: relative; height: 10cqh; border: solid #637579; border-width: 0 0 1px 1px; color: var(--accent); }
svg { width: 100%; height: 100%; overflow: visible; }
i { position: absolute; inset-block: 0; border-left: 2px dashed #ffbe70; }
b { position: absolute; top: 0; width: 9px; height: 9px; border-radius: 50%; background: #ffda81; transform: translate(-50%, -50%); }
</style>
