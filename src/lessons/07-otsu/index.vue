<script setup lang="ts">
import { computed, ref, shallowRef, useTemplateRef } from 'vue'
import { toGrayscale } from '../03-grayscale/toGrayscale'
import { binarize } from '../05-binary/binarize'
import { countGrayValues } from '../06-histogram/histogram'
import { bestThreshold, scoreThresholds } from './otsu'
import GrayHistogram from '../06-histogram/GrayHistogram.vue'
import VarianceCurve from './VarianceCurve.vue'
import LessonPanel from '../../components/LessonPanel.vue'
import { onFrame, width, height } from '../../composables/useCamera'
import { threshold } from '../../composables/session'

const grayscale = useTemplateRef('grayscale')
const binary = useTemplateRef('binary')
const counts = shallowRef(new Uint32Array(256))
const mode = ref<'live' | 'manual' | 'search' | 'done'>('live')
const manual = ref(threshold.value)
const cursor = ref(1)
const compare = ref(false)
const scanning = computed(() => mode.value === 'search')
const result = computed(() => scoreThresholds(counts.value))
const best = computed(() => bestThreshold(result.value, scanning.value ? cursor.value : 255))
const active = computed(() => scanning.value ? cursor.value :
  mode.value === 'done' && !compare.value ? best.value! : manual.value)
const valid = computed(() => best.value !== null && active.value >= result.value.first && active.value <= result.value.last)

// 同一帧的总方差不变，减去类间方差即为加权组内方差。
const errors = computed(() => {
  const mean = counts.value.reduce((s, n, g) => s + n * g, 0) / (width * height)
  const total = counts.value.reduce((s, n, g) => s + n * (g - mean) ** 2, 0) / (width * height)
  return result.value.scores.map(score => Math.max(0, total - score))
})
let snapshot: ImageData
let started = 0

function freeze() {
  if (mode.value === 'live') snapshot = grayscale.value!.getContext('2d')!.getImageData(0, 0, width, height)
  mode.value = 'manual'
}

function search() {
  freeze()
  compare.value = false
  cursor.value = 1
  started = performance.now()
  mode.value = 'search'
}

onFrame(frame => {
  if (mode.value === 'live') {
    toGrayscale(frame)
    grayscale.value!.getContext('2d')!.putImageData(frame, 0, 0)
    counts.value = countGrayValues(frame)
  } else {
    frame.data.set(snapshot.data)
    if (scanning.value) {
      cursor.value = Math.min(255, 1 + Math.floor((performance.now() - started) / 24))
      if (performance.now() - started >= 255 * 24) mode.value = 'done'
    }
  }
  binarize(frame, active.value)
  binary.value!.getContext('2d')!.putImageData(frame, 0, 0)
})
</script>

<template>
  <LessonPanel>
    <template #stage>
      <div class="step-7">
        <div>灰度图 · {{ mode === 'live' ? '实时' : '已定格' }}
          <canvas ref="grayscale" :width="width" :height="height"></canvas>
        </div>
        <div>二值图 · 阈值 <b>{{ active }}</b>
          <canvas ref="binary" :width="width" :height="height"></canvas>
        </div>
        <GrayHistogram :counts="counts" :threshold="active">
          <div class="split"><strong>← 灰度小于 {{ active }} 变黑</strong><span>其余变白 →</span></div>
        </GrayHistogram>
        <input aria-label="手选阈值" type="range" min="0" max="255" :value="active" :disabled="scanning"
          @input="freeze(); manual = +($event.target as HTMLInputElement).value" />
        <VarianceCurve v-if="scanning || mode === 'done'" :errors="errors" :first="result.first" :last="result.last"
          :threshold="active" :best="best" :scanning="scanning" />
        <div v-else class="preview">
          <template v-if="valid">
            <span>手选阈值 <b>{{ manual }}</b>　组内方差 <strong>{{ errors[manual].toFixed(2) }}</strong></span>
            <span>拖动滑块定格画面。换个阈值，能让组内方差更小吗？</span>
          </template>
          <span v-else>{{ best === null ? '画面只有一种灰度，无法分组。' : '所有像素都在同一组，试着把橙线移到柱子之间。' }}</span>
        </div>
        <div class="modes">
          <template v-if="mode === 'done'">
            <button :aria-pressed="compare" @click="compare = true">手选 {{ manual }}</button>
            <button :aria-pressed="!compare" @click="compare = false">自动 {{ best }}</button>
          </template>
          <button :disabled="scanning || best === null" @click="search">{{ scanning ? '搜索中' : mode === 'done' ? '重新搜索' : '自动寻找阈值' }}</button>
          <button v-if="mode !== 'live'" @click="mode = 'live'">恢复实时画面</button>
        </div>
      </div>
    </template>
    <template #panel>
      <div class="sample">
        <b>哪条橙线把眉毛和皮肤分开了？</b>
        <div class="example labels"><span>灰度值</span><span>眉毛</span><span>皮肤</span></div>
        <div class="example" v-for="cut in [40, 100]" :key="cut">
          <span>阈值 {{ cut }}</span>
          <span v-for="g in [30, 50, 150, 160]" :key="g" :class="{ cut: g === (cut === 40 ? 50 : 150) }"
            :style="{ background: 'rgb(' + g + ' ' + g + ' ' + g + ')', color: g < 128 ? 'white' : 'black' }">{{ g }}</span>
        </div>
        <p>选 40，浅色眉毛（50）混进了皮肤组。选 100，两个眉毛像素都留在黑色组。</p>
        <b>计算机不知道哪格是眉毛，怎么选？</b>
        <p>看每个灰度离本组均值有多远。选 100 时，两组均值是 40 和 155，四个像素分别相差 10、10、5、5。</p>
        <p>把这些距离平方再平均，就是<strong>组内方差</strong>。</p>
        <strong>（10² + 10² + 5² + 5²）÷ 4 = 62.5</strong>
        <p>阈值 40 的组内方差是 1850，比 62.5 大，所以选 100。</p>
        <p v-if="scanning" class="action">橙线逐个试阈值，黄点标出目前最低的组内方差。</p>
        <p v-else-if="mode === 'done'" class="action">大津法选组内方差最小的阈值。对同一张图，这也让组间方差最大。</p>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.step-7 { width: 94cqw; align-self: start; margin-top: 14px; display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 10px; text-align: center; font-size: 14px; }
canvas { position: static; display: block; width: min(100%, 52cqh, calc(94cqh - 400px)); height: auto; margin: 6px auto 0; }
.histogram, .variance, .preview, input, .modes { grid-column: 1 / -1; }
.step-7 :deep(.plot) { height: 15cqh; }
.split { display: flex; justify-content: space-between; margin-bottom: 6px; }
input { margin: 0 7px 0 51px; accent-color: #ffbe70; min-width: 0; }
.preview { display: grid; align-content: center; gap: 12px; min-height: calc(10cqh + 78px); }
.step-7 b { color: #ffbe70; }
.modes { justify-self: center; width: min(100%, 620px); }
.modes button { background: #121a1d; font-size: clamp(12px, 2cqw, 15px); }
.sample { margin-top: 14px; padding-top: 14px; }
.sample p { margin: 8px 0; line-height: 1.6; }
.example { display: grid; grid-template-columns: 72px repeat(4, 1fr); gap: 6px; margin: 6px 0; font-size: 14px; line-height: 32px; text-align: center; }
.labels span:not(:first-child) { grid-column: span 2; color: var(--accent); }
.example .cut { box-shadow: -4px 0 #ffbe70; }
</style>
