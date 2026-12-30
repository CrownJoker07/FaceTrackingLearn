<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { toGrayscale } from '../03-grayscale/toGrayscale'
import { binarize } from './binarize'
import PixelAxes from '../../components/PixelAxes.vue'
import LessonPanel from '../../components/LessonPanel.vue'
import { onFrame, width, height } from '../../composables/useCamera'
import { threshold } from '../../composables/session'
import { column, row, pickPixel, pixelStyle } from '../01-pixel/pixel'

const bitsPerPixel = [3 * 8, 8, 1]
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
      <div class="experiment">
        <div class="sizes">
          <div class="caption">每帧理论数据量 · 紧凑存储</div>
          <div v-for="bits in bitsPerPixel" :key="bits" class="size">
            <b>{{ width * height * bits / 8 / 1024 }} KiB</b>
            <span>{{ bits }} 位 / 像素</span>
            <code>{{ width }} × {{ height }} × {{ bits }} <span>÷ 8 ÷ 1024</span></code>
            <div class="bar"><div :style="{ width: bits / bitsPerPixel[0] * 100 + '%' }"></div></div>
            <span v-if="bits === bitsPerPixel[0]">RGB 原图基准</span>
            <strong v-else>较原图减少 {{ ((1 - bits / bitsPerPixel[0]) * 100).toFixed(2) }}%</strong>
          </div>
        </div>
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
      </div>
    </template>
    <template #panel>
      <div class="sample">
        <div class="label">采样像素 <code>({{ column }}, {{ row }})</code></div>
        <div class="rule" :class="{ active: !bit }">灰度值 ＜ 阈值 <code>→ 0（黑）</code></div>
        <div class="rule" :class="{ active: bit }">灰度值 ≥ 阈值 <code>→ 1（白）</code></div>
      </div>
    </template>
    <template #equation>
      <p class="units">RGB 每个通道占 8 位，共 3 × 8 = 24 位。用像素总数乘以每像素位数，得到每帧位数。除以 8 换成字节，再除以 1024 换成 KiB。</p>
    </template>
  </LessonPanel>
</template>

<style scoped>
.experiment { width: 96cqw; }
.step-5 { width: 100%; }
.sizes {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  text-align: center;
  font-size: clamp(11px, 1.3cqw, 14px);
  color: #a8babc;
  padding-bottom: 16px;
  margin-bottom: 16px;
  border-bottom: 1px solid var(--line);
}
.caption { grid-column: 1 / -1; }
.size { display: grid; gap: 4px; }
.size b { color: #edf4f3; font-size: clamp(16px, 2cqw, 22px); }
.size code span { white-space: nowrap; }
.bar { margin: 4px 8%; height: 5px; background: #304044; border-radius: 4px; }
.bar div { height: 100%; border-radius: inherit; background: var(--accent); }
.units { margin-top: 12px; font-size: 13px; }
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
  .size code span { display: block; }
  .phase { font-size: 11px; gap: 5px; }
  .phase code { font-size: 11px; flex-direction: column; gap: 4px; }
  .phase + .phase::before { font-size: 15px; top: 35%; }
}
</style>
