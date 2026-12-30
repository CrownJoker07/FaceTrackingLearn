<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  counts: Uint32Array
  threshold: number
  mean: number
  groups: { mean: number }[]
  total: number
  within: number
}>()

// 按像素在灰度排序中的位置等距抽样，让两行演示使用相同的像素。
const pixels = computed(() => {
  const size = props.counts.reduce((sum, n) => sum + n, 0)
  let gray = 0
  let end = props.counts[0]
  return Array.from({ length: 49 }, (_, i) => {
    const rank = Math.round(i * (size - 1) / 48)
    while (rank >= end) end += props.counts[++gray]
    return gray
  })
})
</script>

<template>
  <div class="gather">
    <div class="legend">灰度 0 <span>抽样演示 · 方差按全部像素计算</span> 255</div>
    <div v-for="split in [0, 1]" :key="split" class="row">
      <div class="legend" v-if="split">
        <span>暗组均值 {{ groups[0].mean.toFixed(1) }} · 亮组均值 {{ groups[1].mean.toFixed(1) }}</span>
        <strong>组内方差 {{ within.toFixed(2) }}</strong>
      </div>
      <div class="legend" v-else>
        <span>全图均值 {{ mean.toFixed(1) }}</span>
        <strong>总方差 {{ total.toFixed(2) }}</strong>
      </div>
      <div class="axis">
        <i v-if="!split" :style="{ left: mean / 255 * 100 + '%' }"></i>
        <template v-else>
          <i v-for="(group, i) in groups" :key="i" :style="{ left: group.mean / 255 * 100 + '%' }"></i>
        </template>
        <span v-for="(g, i) in pixels" :key="i" class="pixel" :style="{
          '--from': g / 255 * 100 + '%',
          top: 15 + (i % 5) * 17.5 + '%',
          background: 'rgb(' + g + ' ' + g + ' ' + g + ')',
          '--target': (split ? groups[g < threshold ? 0 : 1].mean : mean) / 255 * 100 + '%',
          '--edge': !split ? '#ffda81' : g < threshold ? 'var(--accent)' : '#edf4f3'
        }"></span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.gather { grid-column: 1 / -1; margin: 0 12px; font-variant-numeric: tabular-nums; }
.legend { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 4px; }
.gather > .legend { color: #b4c2c5; border-bottom: 4px solid; border-image: linear-gradient(to right, black, white) 1; padding-bottom: 5px; }
.row { margin-top: 12px; }
.legend + .row strong { color: #ffda81; }
.axis { position: relative; height: max(48px, 7cqh); margin-top: 5px; background: #121a1d; }
i { position: absolute; inset-block: 0; border-left: 2px dashed #ffda81; }
.row:last-child i:first-child { border-color: var(--accent); }
.row:last-child i:nth-child(2) { border-color: #edf4f3; }
.pixel { position: absolute; left: var(--from); width: 7px; height: 7px; border: 1px solid var(--edge); transform: translate(-50%, -50%); }
@media (prefers-reduced-motion: no-preference) {
  .pixel { animation: gather 6.5s ease-in-out infinite; }
  .row:last-child .pixel { animation-delay: 2.6s; }
}
@keyframes gather {
  10% { left: var(--from); opacity: 1; }
  40%, 83% { left: var(--target); opacity: 1; }
  90% { left: var(--target); opacity: 0; }
  91% { left: var(--from); opacity: 0; }
}
</style>
