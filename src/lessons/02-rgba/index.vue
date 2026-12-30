<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { splitChannels } from './splitChannels'
import { matchRgb } from './matchRgb'
import LessonPanel from '../../components/LessonPanel.vue'
import PixelAxes from '../../components/PixelAxes.vue'
import { onFrame, width, height } from '../../composables/useCamera'
import { pickPixel, pixelStyle, column, row } from '../01-pixel/pixel'

const original = useTemplateRef('original')
const result = useTemplateRef('result')
const channels = ['R', 'G', 'B']
const canvases: HTMLCanvasElement[] = []
const planes = channels.map(() => new ImageData(width, height))
const mask = new ImageData(width, height)
const sample = ref<number[]>([])
const tolerance = ref(0)
const count = ref(0)
const total = width * height
// 通道值只能在 0～255 之间，超出的部分无需显示。
const ranges = computed(() => sample.value.map(value => ({
  min: Math.max(0, value - tolerance.value),
  max: Math.min(255, value + tolerance.value),
})))
let current: ImageData

function selectColor(event: MouseEvent) {
  if (!current) return
  pickPixel(event)
  const i = (row.value * width + column.value) * 4
  // 只在点击时取色，避免头部移动后把背景当成新样本。
  sample.value = Array.from(current.data.subarray(i, i + 3))
  updateMask()
}

function updateMask() {
  count.value = matchRgb(current, mask, sample.value, tolerance.value)
  result.value!.getContext('2d')!.putImageData(mask, 0, 0)
}

watch(tolerance, () => {
  if (sample.value.length) updateMask()
})

onFrame(frame => {
  current = frame
  original.value!.getContext('2d')!.putImageData(frame, 0, 0)
  splitChannels(frame, planes)
  canvases.forEach((canvas, i) => canvas.getContext('2d')!.putImageData(planes[i], 0, 0))
  if (sample.value.length) updateMask()
})
</script>

<template>
  <LessonPanel>
    <template #stage>
      <div class="experiment" :style="pixelStyle">
        <div class="large">
          <canvas ref="original" class="source" :width="width" :height="height" @click="selectColor"></canvas>
          <PixelAxes :x="0" :y="0" />
          <i v-if="sample.length" class="dot"></i>
          <b>原图 · 点击取色</b>
        </div>
        <div class="large">
          <canvas ref="result" :width="width" :height="height"></canvas>
          <span v-if="!sample.length">点击左图的眉毛开始匹配</span>
          <b>白色 · 匹配成功</b>
        </div>
        <div v-for="(channel, i) in channels" :key="channel">
          <canvas :ref="el => canvases[i] = el as HTMLCanvasElement" :width="width" :height="height"></canvas>
          <i v-if="sample.length" class="dot"></i>
          <b>{{ channel }}</b>
        </div>
      </div>
    </template>
    <template #panel>
      <div class="sample">
        <div class="label">取色时的 RGB <code v-if="sample.length">({{ column }}, {{ row }})</code></div>
        <div class="values">
          <div v-for="(channel, i) in channels" :key="channel">{{ channel }}<strong>{{ sample[i] ?? '—' }}</strong></div>
        </div>
        <label class="slider">容差
          <input v-model.number="tolerance" type="range" min="0" max="255">
          <output>±{{ tolerance }}</output>
        </label>
        <div class="conditions">
          <span>匹配条件<br>三项同时满足</span>
          <div v-if="sample.length">
            <code v-for="(range, i) in ranges" :key="channels[i]">{{ range.min }} ≤ {{ channels[i] }} ≤ {{ range.max }}</code>
          </div>
          <span v-else>点击原图取色</span>
        </div>
        <div class="label">匹配像素 / 总像素
          <code>{{ sample.length ? count.toLocaleString('zh-CN') : '—' }} / {{ total.toLocaleString('zh-CN') }}</code>
        </div>
        <div class="label">匹配占比
          <strong>{{ sample.length ? (count / total * 100).toFixed(2) + '%' : '—' }}</strong>
        </div>
        <span>绿圈标出取色位置。再点原图可更换样本。</span>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.experiment { width: min(96cqw, 150cqh); display: grid; grid-template-columns: repeat(6, 1fr); gap: 1cqw; }
.experiment > div { grid-column: span 2; position: relative; aspect-ratio: 4 / 3; background: #101719; display: grid; place-items: center; }
.experiment > .large { grid-column: span 3; }
.source { cursor: crosshair; }
.experiment b, .experiment span { position: absolute; pointer-events: none; font-size: clamp(10px, 1.6cqw, 14px); }
.experiment b { bottom: 4%; right: 3%; padding: 3px 6px; background: #080c0ee6; border-radius: 4px; }
.dot { position: absolute; top: var(--y); left: var(--x); transform: translate(-50%, -50%); pointer-events: none; width: 9px; height: 9px; border-radius: 50%; outline: 2px solid var(--accent); box-shadow: 0 0 0 3px #091112aa; }
.values { display: grid; grid-template-columns: repeat(3, 1fr); }
.conditions { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.conditions code { display: block; text-align: right; line-height: 1.5; }
.values div:nth-child(1), .conditions code:nth-child(1) { color: #ff8686; }
.values div:nth-child(2), .conditions code:nth-child(2) { color: #86eda5; }
.values div:nth-child(3), .conditions code:nth-child(3) { color: #86baff; }
.values strong { display: block; color: white; font-size: 20px; margin-top: 6px; }
.slider { margin: 18px 0; }
.slider output { min-width: 4ch; }
.sample span { font-size: 14px; color: #a8babc; }
</style>
