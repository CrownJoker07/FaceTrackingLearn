<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'
import PixelAxes from '../../components/PixelAxes.vue'
import LessonPanel from '../../components/LessonPanel.vue'
import { onFrame, width, height } from '../../composables/useCamera'
import { pickPixel, column, row, pixelStyle } from './pixel'

const color = useTemplateRef('color')
const detail = useTemplateRef('detail')

const channels = ['R 红色', 'G 绿色', 'B 蓝色', 'A 不透明度']
const rgba = shallowRef(new Uint8ClampedArray(4))
const swatch = computed(() => {
  const [r, g, b, a] = rgba.value
  return `rgba(${r}, ${g}, ${b}, ${a / 255})`
})

onFrame((frame) => {
  // 放大图的中心和通道读数都取自当前帧的同一个像素。
  const index = (row.value * width + column.value) * 4
  rgba.value = frame.data.subarray(index, index + 4)
  const colorCtx = color.value!.getContext('2d')!
  colorCtx.putImageData(frame, 0, 0)
  const detailCtx = detail.value!.getContext('2d')!
  detailCtx.clearRect(0, 0, 11, 11)
  detailCtx.putImageData(frame, 5 - column.value, 5 - row.value)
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
      <div class="zoom" :class="{ raised: row >= height / 2 }">
        <div class="detail">
          <canvas ref="detail" width="11" height="11" aria-label="采样点周围的 11 × 11 像素"></canvas>
        </div>
        <span aria-hidden="true">→</span>
        <div class="swatch" :style="{ backgroundColor: swatch }"></div>
        <span>局部放大</span><span>单个像素</span>
      </div>
    </template>
    <template #panel>
      <div class="sample">
        <div class="label">画面分辨率 <code>{{ width }} × {{ height }}</code></div>
        <div class="label">像素总数 <code>{{ (width * height).toLocaleString('zh-CN') }}</code></div>
        <h3>一个像素的组成</h3>
        <div class="label">位置 (x, y) <strong>({{ column }}, {{ row }})</strong></div>
        <div class="label">颜色 <span class="chip" :style="{ backgroundColor: swatch }"></span></div>
        <div v-for="(channel, i) in channels" :key="channel" class="component">
          {{ channel }}
          <code>{{ rgba[i] }}</code>
          <div class="track"><div :style="{ width: rgba[i] / 255 * 100 + '%' }"></div></div>
        </div>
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
.zoom {
  position: absolute;
  bottom: 4%;
  right: 4%;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 6px 8px;
  width: min(46cqw, 54cqh, 330px);
  padding: 10px;
  pointer-events: none;
  z-index: 2;
  background: #081312e6;
  border-radius: 10px;
  font-size: clamp(11px, 1.5cqw, 14px);
  text-align: center;
}
.zoom.raised { top: max(36px, 4%); bottom: auto; }
.zoom span:first-of-type { color: var(--accent); font-size: 18px; }
.zoom span:last-child { grid-column: 3; }
.detail, .swatch { position: relative; aspect-ratio: 1; outline: 1px solid #ffffff55; }
.detail { background: #1e292b; }
.chip { width: 38px; height: 20px; border: 1px solid #ffffff55; border-radius: 4px; }
.component { display: grid; grid-template-columns: 6em 3ch 1fr; gap: 12px; align-items: center; margin: 8px 0; font-size: 14px; }
.component:nth-last-child(4) { color: #ff8686; }
.component:nth-last-child(3) { color: #86eda5; }
.component:nth-last-child(2) { color: #86baff; }
.component code { color: #edf4f3; text-align: right; }
.track { height: 6px; border-radius: 4px; background: #304044; overflow: hidden; }
.track div { height: 100%; background: currentColor; }
.detail::before, .detail::after { content: ''; position: absolute; inset: 0; z-index: 1; }
.detail::before { background: linear-gradient(#1117 1px, transparent 1px), linear-gradient(90deg,#1117 1px,transparent 1px); background-size: calc(100% / 11) calc(100% / 11); }
.detail::after { inset: calc(500% / 11); outline: 2px solid var(--accent); }
</style>
