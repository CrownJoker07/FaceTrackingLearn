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
        <PixelAxes :x="0" :y="0" />
        <div class="marker"></div>
      </div>
      <div class="detail">
        <canvas ref="detail" width="11" height="11" aria-label="采样点周围的 11 × 11 像素"></canvas>
      </div>
    </template>
    <template #panel>
      <div class="sample">
        <div class="label">采样像素 <code>({{ column }}, {{ row }})</code></div>
        <code>第 {{ row + 1 }} 行 · 第 {{ column + 1 }} 列</code>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.detail { position: absolute; bottom: 4%; right: 4%; width: min(22%, 155px); aspect-ratio: 1; pointer-events: none; z-index: 2; outline: 2px solid var(--accent); }
.detail::before, .detail::after { content: ''; position: absolute; inset: 0; z-index: 1; }
.detail::before { background: linear-gradient(#1117 1px, transparent 1px), linear-gradient(90deg,#1117 1px,transparent 1px); background-size: calc(100% / 11) calc(100% / 11); }
.detail::after { inset: calc(500% / 11); outline: 2px solid var(--accent); }
</style>
