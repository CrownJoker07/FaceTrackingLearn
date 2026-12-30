<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  scores: Float64Array, first: number, last: number, best: number | null,
  threshold: number, name: string, minimize: boolean, scanning: boolean
}>()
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
      <span v-if="best !== null">{{ scanning ? '暂优' : '最优' }} {{ scores[best].toFixed(name === '像素数量' ? 4 : 2) }} · 阈值 {{ best }}</span>
      <span v-else>{{ scanning ? '等待有效分组' : '单一灰度，无法分组' }}</span>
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
.curve { position: relative; height: 10cqh; border: solid #637579; border-width: 0 0 1px 1px; color: var(--accent); }
svg { width: 100%; height: 100%; overflow: visible; }
i { position: absolute; inset-block: 0; border-left: 2px dashed #ffbe70; }
b { position: absolute; top: 0; width: 9px; height: 9px; border-radius: 50%; background: #ffda81; transform: translate(-50%, -50%); }
</style>
