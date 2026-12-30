<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { toGrayscale } from '../03-grayscale/toGrayscale'
import { binarize } from './binarize'
import PixelAxes from '../../components/PixelAxes.vue'
import LessonPanel from '../../components/LessonPanel.vue'
import { onFrame, width, height } from '../../composables/useCamera'
import { threshold } from '../../composables/session'
import { column, row, pickPixel, pixelStyle } from '../01-pixel/pixel'

const color = useTemplateRef('color')
const grayscale = useTemplateRef('grayscale')
const binary = useTemplateRef('binary')
const rgb = ref<number[]>([])
const gray = ref(0)
const bit = computed(() => gray.value < threshold.value ? 0 : 1)

onFrame((frame) => {
  color.value!.getContext('2d')!.putImageData(frame, 0, 0)
  const center = (row.value * width + column.value) * 4
  rgb.value = Array.from(frame.data.subarray(center, center + 3))
  toGrayscale(frame)
  grayscale.value!.getContext('2d')!.putImageData(frame, 0, 0)
  gray.value = frame.data[center]
  binarize(frame, threshold.value)
  binary.value!.getContext('2d')!.putImageData(frame, 0, 0)
})
</script>

<template>
  <LessonPanel>
    <template #stage>
      <div class="frame step-5" :style="pixelStyle">
        <div class="phase">
          <b>原图 · 3 个值</b>
          <code><i :style="{ background: 'rgb(' + rgb.join(',') + ')' }"></i>({{ rgb.join(',') }})</code>
          <span>16,777,216 种颜色</span>
        </div>
        <div class="phase">
          <b>灰度图 · 1 个值</b>
          <code><i :style="{ background: 'rgb(' + [gray, gray, gray].join(',') + ')' }"></i>{{ gray }}</code>
          <span>256 种灰度</span>
        </div>
        <div class="phase">
          <b>二值图 · 0 或 1</b>
          <code><i :style="{ background: bit ? 'white' : 'black' }"></i>{{ bit }}</code>
          <span>2 种状态</span>
        </div>
        <canvas @click="pickPixel" class="original" ref="color" :width="width" :height="height"></canvas>
        <canvas @click="pickPixel" class="gray" ref="grayscale" :width="width" :height="height"></canvas>
        <canvas @click="pickPixel" class="binary" ref="binary" :width="width" :height="height"></canvas>
        <PixelAxes v-for="n in 3" :key="n" :x="0" :y="0" :style="{ gridColumn: n, gridRow: 2 }" />
        <div v-for="n in 3" :key="'marker' + n" class="overlay" :style="{ gridColumn: n, gridRow: 2 }">
          <div class="marker"></div>
        </div>
        <div class="threshold">
          <label for="threshold">阈值 <strong>{{ threshold }}</strong></label>
          <div class="slider">
            0
            <input id="threshold" v-model.number="threshold" type="range" min="0" max="255">
            255
          </div>
        </div>
      </div>
    </template>
    <template #panel>
      <div class="sample">
        <div class="label">采样像素 <code>({{ column }}, {{ row }})</code></div>
        <div class="rule" :class="{ active: !bit }">灰度值 ＜ 阈值 <code>→ 0（黑）</code></div>
        <div class="rule" :class="{ active: bit }">灰度值 ≥ 阈值 <code>→ 1（白）</code></div>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.step-5 .axes { position: relative; inset: auto; font-size: clamp(9px, 1.2cqw, 12px); }
.step-5 canvas { pointer-events: auto; cursor: crosshair; }
.overlay { position: relative; pointer-events: none; }
.step-5 .marker {
  left: var(--x); top: var(--y); transform: translate(-50%, -50%);
  width: 10px; height: 10px; border-radius: 50%; outline: 2px solid var(--accent);
  box-shadow: 0 0 0 3px #091112aa;
}
.phase { position: relative; grid-row: 1; display: grid; gap: 8px; padding-bottom: 6px; }
.phase code { display: flex; justify-content: center; align-items: center; gap: 8px; font-size: clamp(14px, 1.9cqw, 20px); }
.phase i { width: 1em; height: 1em; border: 1px solid #ffffff55; border-radius: 3px; }
.phase span { color: #a8babc; }
.phase + .phase::before {
  content: '→'; position: absolute; top: 46%; left: -5px; transform: translate(-50%, -50%);
  font-size: 22px; color: var(--accent);
}
.rule { display: flex; justify-content: space-between; color: #a8babc; line-height: 2; }
.rule.active { color: var(--accent); font-weight: bold; }
@container (max-width: 620px) {
  .phase { font-size: 11px; gap: 5px; }
  .phase code { font-size: 11px; flex-direction: column; gap: 4px; }
  .phase + .phase::before { font-size: 15px; top: 35%; }
}
</style>
