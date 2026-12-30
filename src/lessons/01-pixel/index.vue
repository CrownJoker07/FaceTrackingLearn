<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import PixelAxes from '../../components/PixelAxes.vue'
import LessonPanel from '../../components/LessonPanel.vue'
import { onFrame, width, height } from '../../composables/useCamera'
import { pickPixel, column, row, pixelStyle } from './pixel'

const color = useTemplateRef('color')
const detail = useTemplateRef('detail')

const guides = useTemplateRef('guides')
const marker = useTemplateRef('marker')
const block = useTemplateRef('block')
const paths = shallowRef<string[]>([])

// 把三个元素的实际位置换算到同一个 SVG 坐标系，连线停在边缘，保留中心颜色。
function alignGuides() {
  const origin = guides.value!.getBoundingClientRect()
  const point = marker.value!.getBoundingClientRect()
  const grid = detail.value!.getBoundingClientRect()
  const target = block.value!.getBoundingClientRect()
  const x = point.left + point.width / 2 - origin.left
  const y = point.top + point.height / 2 - origin.top
  const cx = grid.left + grid.width / 2 - origin.left
  const cy = grid.top + grid.height / 2 - origin.top
  const halfCell = grid.width / 22
  const dx = cx - x
  const dy = cy - y
  const start = 8 / Math.hypot(dx, dy)
  // 沿绿圈到放大图中心的直线，找到与图边缘的交点。
  const edge = 0.5 / Math.max(Math.abs(dx) / grid.width, Math.abs(dy) / grid.height)
  paths.value = [
    `M ${x + dx * start} ${y + dy * start} L ${cx - dx * edge} ${cy - dy * edge}`,
    `M ${cx + halfCell} ${cy} H ${target.left - origin.left}`,
  ]
}

const observer = new ResizeObserver(alignGuides)
onMounted(() => {
  observer.observe(guides.value!)
  observer.observe(detail.value!)
})
watch([column, row], alignGuides, { flush: 'post' })
onBeforeUnmount(() => observer.disconnect())

const channels = ['R', 'G', 'B', 'A']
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
        <div ref="marker" class="marker"></div>
      </div>
      <div class="zoom" :class="{ raised: row >= height / 2 }">
        <div class="detail">
          <canvas ref="detail" width="11" height="11" aria-label="采样点周围的 11 × 11 像素"></canvas>
        </div>
        <div ref="block" class="swatch" :style="{ backgroundColor: swatch }"></div>
        <div class="channels">
          <div v-for="(channel, i) in channels" :key="channel" class="component">
            <b>{{ channel }}</b>
            <code>{{ rgba[i] }}</code>
            <div class="track"><div :style="{ width: rgba[i] / 255 * 100 + '%' }"></div></div>
          </div>
        </div>
        <span>局部放大</span><span>单个像素</span><span>通道分解</span>
      </div>
      <svg ref="guides" class="guides" aria-hidden="true">
        <defs>
          <marker id="pixel-arrow" markerWidth="6" markerHeight="6" refX="6" refY="3" orient="auto">
            <path d="M0 0 L6 3 L0 6 Z" fill="var(--accent)" />
          </marker>
        </defs>
        <path v-for="path in paths" :key="path" :d="path" fill="none"
          stroke="var(--accent)" stroke-width="1.5" marker-end="url(#pixel-arrow)" />
      </svg>
    </template>
    <template #panel>
      <div class="sample">
        <div class="label">画面分辨率 <code>{{ width }} × {{ height }}</code></div>
        <div class="label">像素总数 <code>{{ (width * height).toLocaleString('zh-CN') }}</code></div>
        <div class="label">当前坐标 (x, y) <strong>({{ column }}, {{ row }})</strong></div>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.coordinates {
  position: absolute;
  z-index: 4;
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
  grid-template-columns: 1fr 1fr 1.2fr;
  align-items: center;
  gap: 6px clamp(16px, 3cqw, 28px);
  width: min(86cqw, 84cqh, 520px);
  padding: 10px;
  pointer-events: none;
  z-index: 2;
  background: #081312e6;
  border-radius: 10px;
  font-size: clamp(11px, 1.5cqw, 14px);
  text-align: center;
}
.zoom.raised { top: max(36px, 4%); bottom: auto; }
.guides {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 3;
  filter: drop-shadow(0 1px 1px #081312);
}
.detail, .swatch { position: relative; aspect-ratio: 1; outline: 1px solid #ffffff55; }
.detail { background: #1e292b; }
.channels { position: relative; display: grid; align-self: stretch; }
.channels::before {
  content: '→';
  position: absolute;
  right: 100%;
  top: 50%;
  transform: translateY(-50%);
  width: clamp(16px, 3cqw, 28px);
  color: var(--accent);
}
.component { display: grid; grid-template-columns: 1em 3ch 1fr; gap: 6px; align-items: center; }
@container (max-height: 360px) {
  .zoom { width: min(86cqw, 310px); padding: 6px; gap: 3px 16px; font-size: 11px; }
  .zoom.raised { top: 4%; }
  .channels::before { width: 16px; }
}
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
