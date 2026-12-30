<script setup lang="ts">
import { useTemplateRef } from 'vue'
import PixelAxes from '../../components/PixelAxes.vue'
import LessonPanel from '../../components/LessonPanel.vue'
import { onFrame, width, height } from '../../composables/useCamera'
import { pickPixel, column, row, pixelStyle } from './pixel'

const color = useTemplateRef('color')
const detail = useTemplateRef('detail')

onFrame((frame) => {
  const colorCtx = color.value!.getContext('2d')!
  colorCtx.putImageData(frame, 0, 0)
  const detailCtx = detail.value!.getContext('2d')!
  detailCtx.clearRect(0, 0, 11, 11)
  detailCtx.drawImage(colorCtx.canvas, column.value - 5, row.value - 5, 11, 11, 0, 0, 11, 11)
})
</script>

<template>
  <LessonPanel>
    <template #stage>
      <div class="frame step-1" :style="pixelStyle">
        <canvas class="original" @click="pickPixel" ref="color" :width="width" :height="height"></canvas>
        <PixelAxes :x="0" :y="0">
          <template #x>x = {{ width - 1 }}</template>
          <template #y>y = {{ height - 1 }}</template>
        </PixelAxes>
        <code class="coordinates" :class="{ above: row >= height / 2 }">({{ column }}, {{ row }})</code>
        <div class="marker"></div>
      </div>
      <div class="detail" :class="{ raised: column >= width / 2 && row >= height / 2 }">
        <canvas ref="detail" width="11" height="11" aria-label="采样点周围的 11 × 11 像素"></canvas>
      </div>
    </template>
    <template #panel>
      <div class="sample">
        <div class="label">画面分辨率 <code>{{ width }} × {{ height }}</code></div>
        <h3>当前选中像素</h3>
        <div class="label">水平坐标 x <code>{{ column }}</code></div>
        <div class="label">垂直坐标 y <code>{{ row }}</code></div>
        <div class="label">像素坐标 (x, y) <strong>({{ column }}, {{ row }})</strong></div>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
h3 { font-size: 16px; margin: 20px 0 14px; }
.coordinates {
  position: absolute;
  z-index: 3;
  pointer-events: none;
  left: clamp(50px, var(--x), 100% - 50px);
  top: max(38px, var(--y) + 14px);
  transform: translateX(-50%);
  padding: 3px 6px;
  border-radius: 4px;
  background: #081312e6;
  color: var(--accent);
  font-size: 13px;
  white-space: nowrap;
}
.coordinates.above { top: auto; bottom: max(34px, 100% - var(--y) + 14px); }
.detail.raised { top: max(40px, 8%); bottom: auto; }
.detail { position: absolute; bottom: 4%; right: 4%; width: min(22%, 155px); aspect-ratio: 1; pointer-events: none; z-index: 2; outline: 2px solid var(--accent); }
.detail::before, .detail::after { content: ''; position: absolute; inset: 0; z-index: 1; }
.detail::before { background: linear-gradient(#1117 1px, transparent 1px), linear-gradient(90deg,#1117 1px,transparent 1px); background-size: calc(100% / 11) calc(100% / 11); }
.detail::after { inset: calc(500% / 11); outline: 2px solid var(--accent); }
</style>
