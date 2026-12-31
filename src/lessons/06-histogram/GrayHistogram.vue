<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'

const props = defineProps<{ counts: Uint32Array, threshold: number, countingPeak?: number, highlight?: number }>()
const bars = useTemplateRef('bars')
defineExpose({ bars })
const peak = computed(() => props.countingPeak ?? Math.max(1, ...props.counts))
const total = computed(() => props.counts.reduce((sum, count) => sum + count, 0))
const hovered = ref<number | null>(null)

function inspect(event: PointerEvent) {
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const index = Math.floor((event.clientX - rect.left) / rect.width * 256)
  hovered.value = Math.max(0, Math.min(255, index))
}
</script>

<template>
  <div class="histogram">
    <div class="legend">
      <span>像素数</span>
      <span v-if="highlight !== undefined" class="marked">灰度 {{ highlight }} · {{ counts[highlight].toLocaleString() }} 个像素</span>
      <span v-else-if="hovered !== null && total">
        灰度 {{ hovered }} · {{ counts[hovered].toLocaleString() }} 个 · {{ (counts[hovered] / total * 100).toFixed(2) }}%
      </span>
      <span v-else>共 {{ total.toLocaleString() }} 个像素</span>
    </div>
    <slot />
    <div class="plot" @pointermove="inspect" @pointerdown="inspect" @pointerleave="hovered = null">
      <span class="peak">{{ peak.toLocaleString() }}</span>
      <span class="zero">0</span>
      <svg ref="bars" viewBox="0 0 256 100" preserveAspectRatio="none" role="img" aria-label="各灰度值的像素数量">
        <rect v-for="(count, i) in counts" :key="i" :x="i" y="0" width="1"
          :height="count / peak * 100" :fill="i === highlight ? '#ffda81' : countingPeak || i < threshold ? '#62efd1' : '#a2b6c3'" />
      </svg>
      <i v-if="!countingPeak" class="boundary" :style="{ left: threshold / 256 * 100 + '%' }"></i>
      <i v-if="highlight !== undefined" class="target" :style="{ left: (highlight + 0.5) / 256 * 100 + '%' }"></i>
      <i v-else-if="hovered !== null" class="cursor" :style="{ left: (hovered + 0.5) / 256 * 100 + '%' }"></i>
    </div>
    <div class="scale"><span>0</span><span>64</span><span>128</span><span>192</span><span>255</span></div>
  </div>
</template>

<style scoped>
.histogram { margin: 0 14px 0 58px; color: #b4c2c5; font-size: 12px; font-variant-numeric: tabular-nums; }
.legend, .scale { display: flex; justify-content: space-between; }
.legend { margin: 0 0 10px -52px; }
.plot { position: relative; height: clamp(90px, 20cqh, 185px); border-left: 1px solid #637579; cursor: crosshair; background: repeating-linear-gradient(#283437 0 1px, transparent 1px 25%); }
.peak, .zero { position: absolute; right: calc(100% + 6px); }
.zero { bottom: 0; }
svg { display: block; width: 100%; height: 100%; transform: scaleY(-1); shape-rendering: crispEdges; }
i { position: absolute; inset-block: 0; pointer-events: none; }
.boundary { border-left: 2px dashed #ffbe70; }
.marked { color: #ffda81; }
.target { width: max(3px, calc(100% / 256)); transform: translateX(-50%); background: #ffda8144; border-bottom: 4px solid #ffda81; box-shadow: 0 0 8px #ffda8177; }
.cursor { border-left: 1px solid white; }
.scale { border-top: 7px solid; border-image: linear-gradient(to right, black, white) 1; padding-top: 4px; }
</style>
